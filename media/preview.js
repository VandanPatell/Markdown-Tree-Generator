const api = acquireVsCodeApi();

const saved = api.getState() || {};

let tree, boxes = new Map, excluded = new Set, expanded = new Set(saved.expanded || []);

function walk(nodes, fn) {
    nodes.forEach(n => {
        fn(n);
        walk(n.children, fn);
    });
}

function update() {
    api.postMessage({
        type: 'selection',
        excluded: [ ...excluded ]
    });
}

function draw() {
    boxes = new Map;
    const container = document.getElementById('files');
    container.replaceChildren();
    document.getElementById('root').textContent = tree.name + '/';
    document.getElementById('empty').hidden = tree.children.length > 0;
    function append(nodes, parent) {
        nodes.forEach(node => {
            const li = document.createElement('li'), label = document.createElement('label'), input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = !excluded.has(node.path);
            boxes.set(node.path, input);
            const row = document.createElement('div');
            row.className = 'file-row';
            label.append(input, document.createTextNode(node.name + (node.directory ? '/' : '')));
            row.append(label);
            li.append(row);
            parent.append(li);
            if (node.directory && node.children.length) {
                const toggle = document.createElement('button'), ul = document.createElement('ul');
                toggle.type = 'button';
                toggle.className = 'disclosure';
                ul.id = 'folder-' + boxes.size;
                toggle.setAttribute('aria-controls', ul.id);
                function updateExpansion() {
                    const open = expanded.has(node.path);
                    ul.hidden = !open;
                    toggle.textContent = open ? '▾' : '▸';
                    toggle.setAttribute('aria-expanded', String(open));
                    toggle.setAttribute('aria-label', (open ? 'Collapse ' : 'Expand ') + node.name);
                }
                toggle.addEventListener('click', () => {
                    if (expanded.has(node.path)) expanded.delete(node.path); else expanded.add(node.path);
                    api.setState({
                        expanded: [ ...expanded ]
                    });
                    updateExpansion();
                });
                row.prepend(toggle);
                li.append(ul);
                append(node.children, ul);
                updateExpansion();
            } else {
                const spacer = document.createElement('span');
                spacer.className = 'disclosure-space';
                spacer.setAttribute('aria-hidden', 'true');
                row.prepend(spacer);
            }
            input.addEventListener('change', () => {
                const checked = input.checked;
                if (checked) excluded.delete(node.path); else excluded.add(node.path);
                walk(node.children, child => {
                    if (checked) excluded.delete(child.path); else excluded.add(child.path);
                });
                if (checked) {
                    let path = node.path;
                    while (path.includes('/')) {
                        path = path.slice(0, path.lastIndexOf('/'));
                        excluded.delete(path);
                    }
                }
                sync();
                update();
            });
        });
    }
    append(tree.children, container);
    sync();
}

function sync() {
    if (!tree) return;
    function visit(nodes) {
        let any = false, all = true;
        nodes.forEach(n => {
            const child = visit(n.children), own = !excluded.has(n.path), box = boxes.get(n.path);
            box.checked = own;
            box.indeterminate = n.children.length > 0 && child.any && !child.all;
            any = any || own || child.any;
            all = all && own && child.all;
        });
        return {
            any: any,
            all: all
        };
    }
    visit(tree.children);
}

window.addEventListener('message', event => {
    const message = event.data;
    if (!message.tree) return;
    const changed = JSON.stringify(tree) !== JSON.stringify(message.tree);
    tree = message.tree;
    excluded = new Set(message.excluded || []);
    if (changed) draw(); else sync();
    document.getElementById('output').textContent = message.markdown;
});

[ 'copy', 'save', 'insert', 'refresh', 'manage' ].forEach(type => document.getElementById(type).addEventListener('click', () => api.postMessage({
    type: type
})));

document.getElementById('all').addEventListener('click', () => {
    excluded.clear();
    sync();
    update();
});

document.getElementById('none').addEventListener('click', () => {
    if (tree) walk(tree.children, n => excluded.add(n.path));
    sync();
    update();
});

api.postMessage({
    type: 'ready'
});
