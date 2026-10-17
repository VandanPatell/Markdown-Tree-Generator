const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// A small DOM adapter runs the shipped webview script without a browser download.
class Element {
    constructor(tag) {
        this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {};
    }
    append(...nodes) {
        this.children.push(...nodes);
    }
    prepend(node) {
        this.children.unshift(node);
    }
    replaceChildren() {
        this.children = [];
    }
    setAttribute(key, value) {
        this.attributes[key] = value;
    }
    addEventListener(event, callback) {
        this.listeners[event] = callback;
    }
    fire(event) {
        this.listeners[event]();
    }
}

test('preview separates expansion from selection and restores host state on reload', () => {
    const elements = new Map();
    const messages = [];
    let receive, stored;
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, new Element('div'));
            return elements.get(id);
        },
        createElement: tag => new Element(tag),
        createTextNode: text => ({ text })
    };
    const api = { getState: () => stored, setState: value => {
        stored = value;
    }, postMessage: value => messages.push(value) };
    const context = { document, window: { addEventListener: (_, callback) => {
        receive = callback;
    } }, acquireVsCodeApi: () => api };
    const script = fs.readFileSync(path.resolve(__dirname, '../../media/preview.js'), 'utf8');
    vm.runInNewContext(script, context);
    const tree = { name: 'project', children: [{ name: 'src', path: 'src', directory: true, children: [
        { name: '<unsafe>.js', path: 'src/a.js', directory: false, children: [] },
        { name: 'b.js', path: 'src/b.js', directory: false, children: [] }
    ] }] };
    receive({ data: { tree, excluded: [], markdown: 'initial' } });
    const folder = document.getElementById('files').children[0];
    const row = folder.children[0], toggle = row.children[0], checkbox = row.children[1].children[0];
    assert.equal(folder.children[1].hidden, true);
    const before = messages.length;
    toggle.fire('click');
    assert.equal(folder.children[1].hidden, false);
    assert.equal(messages.length, before, 'expanding never changes selection');
    assert.equal(stored.expanded[0], 'src');
    checkbox.checked = false;
    checkbox.fire('change');
    assert.deepEqual(Array.from(messages.at(-1).excluded), ['src', 'src/a.js', 'src/b.js']);
    receive({ data: { tree, excluded: ['src/a.js'], markdown: 'updated' } });
    assert.equal(checkbox.indeterminate, true);
    assert.equal(document.getElementById('output').textContent, 'updated');
    vm.runInNewContext(script, { ...context });
    receive({ data: { tree, excluded: ['src/a.js'], markdown: 'restored' } });
    const restored = document.getElementById('files').children[0];
    assert.equal(restored.children[1].hidden, false);
    assert.equal(restored.children[1].children[0].children[0].children[1].children[0].checked, false);
});
