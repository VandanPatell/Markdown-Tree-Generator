const { test: test } = require('node:test');

const assert = require('node:assert/strict');

const fs = require('node:fs');

const os = require('node:os');

const path = require('node:path');

const Module = require('node:module');

const vm = require('node:vm');

test('manager messages persist exclusions and restore defaults without editing Git rules', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ignore-panel-'));
    try {
        fs.mkdirSync(path.join(root, 'node_modules'));
        fs.writeFileSync(path.join(root, 'index.js'), '');
        fs.writeFileSync(path.join(root, '.gitignore'), '*.log\n');
        const uri = {
            fsPath: root,
            scheme: 'file'
        };
        let listener, state, git = false;
        const errors = [];
        const panel = {
            webview: {
                cspSource: 'test:',
                asWebviewUri: value => value.fsPath,
                postMessage: async value => {
                    state = value;
                },
                onDidReceiveMessage: callback => {
                    listener = callback;
                    return {
                        dispose() {}
                    };
                }
            },
            onDidDispose() {}
        };
        const vscode = {
            Uri: {
                joinPath: (base, ...parts) => ({
                    fsPath: path.join(base.fsPath, ...parts)
                })
            },
            workspace: {
                fs: {
                    stat: async () => ({
                        type: 2
                    })
                },
                getWorkspaceFolder: () => ({
                    uri: uri
                }),
                textDocuments: [],
                getConfiguration: () => ({
                    get: () => git,
                    update: async (_, value) => {
                        git = value;
                    }
                })
            },
            window: {
                createWebviewPanel: () => panel,
                showErrorMessage: message => errors.push(message)
            },
            ViewColumn: {
                Beside: 2
            },
            ConfigurationTarget: {
                WorkspaceFolder: 3
            },
            FileType: {
                Directory: 2
            }
        };
        function load(filename) {
            const mod = new Module(filename, module);
            mod.filename = filename;
            mod.paths = Module._nodeModulePaths(path.dirname(filename));
            const original = mod.require.bind(mod);
            mod.require = name => name === 'vscode' ? vscode : name.startsWith('.') ? load(require.resolve(path.resolve(path.dirname(filename), name))) : original(name);
            mod._compile(fs.readFileSync(filename, 'utf8'), filename);
            return mod.exports;
        }
        const manager = load(path.resolve(__dirname, '../../src/panels/ignoreManager.js'));
        await manager.openIgnoreManager(uri, {
            fsPath: path.resolve(__dirname, '../..')
        });
        const script = fs.readFileSync(path.resolve(__dirname, '../../media/ignore-manager.js'), 'utf8');
        assert.doesNotThrow(() => new vm.Script(script));
        await listener({
            type: 'ready'
        });
        assert.equal(state.items.find(item => item.path === 'node_modules').excluded, true);
        await listener({
            type: 'toggle',
            path: 'node_modules'
        });
        assert.equal(state.items.find(item => item.path === 'node_modules').excluded, false);
        await listener({
            type: 'toggle',
            path: 'index.js'
        });
        assert.equal(state.items.find(item => item.path === 'index.js').excluded, true);
        await listener({
            type: 'remove',
            pattern: '/index.js'
        });
        assert.equal(state.items.find(item => item.path === 'index.js').excluded, false);
        await listener({
            type: 'git',
            value: true
        });
        assert.equal(state.respectGitignore, true);
        assert.equal(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), '*.log\n');
        assert.deepEqual(errors, []);
        await listener(null);
        vscode.workspace.textDocuments.push({
            uri: {
                fsPath: path.join(root, '.dirtreeignore')
            },
            isDirty: true
        });
        const before = fs.readFileSync(path.join(root, '.dirtreeignore'), 'utf8');
        await listener({
            type: 'add',
            pattern: '*.tmp'
        });
        assert.equal(fs.readFileSync(path.join(root, '.dirtreeignore'), 'utf8'), before);
        assert.match(errors[0], /Save your open/);
    } finally {
        fs.rmSync(root, {
            recursive: true,
            force: true
        });
    }
});
