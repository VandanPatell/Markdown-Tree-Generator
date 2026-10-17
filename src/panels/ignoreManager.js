const vscode = require('vscode');

const fs = require('fs');

const path = require('path');

const { optionsFor: optionsFor, resolveFolder: resolveFolder } = require('../platform/workspace');

const { managerHtml: managerHtml } = require('../webviews/templates');

const { createRules: createRules, appendRules: appendRules, removeRule: removeRule, literalPattern: literalPattern, restorePatterns: restorePatterns } = require('../core/ignoreRules');

async function openIgnoreManager(uri, extensionUri) {
    uri = await resolveFolder(uri, true);
    if (!uri) return;
    const root = uri.fsPath;
    const panel = vscode.window.createWebviewPanel('markdownTree.ignoreManager', 'Visual Ignore Manager', vscode.ViewColumn.Beside, {
        enableScripts: true,
        localResourceRoots: [ vscode.Uri.joinPath(extensionUri, 'media') ]
    });
    let entries = new Map;
    async function refresh() {
        const options = optionsFor(uri), rules = createRules(root, options), items = [];
        entries = new Map;
        async function visit(directory, depth = 0) {
            if (depth > 100) throw new Error('Folder nesting exceeds 100 levels. Exclude deeply nested folders first.');
            for (const entry of (await fs.promises.readdir(directory, {
                withFileTypes: true
            })).sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))) {
                if (items.length >= 3e3) return;
                const full = path.join(directory, entry.name), relative = path.relative(root, full).replace(/\\/g, '/');
                const directoryEntry = entry.isDirectory(), excluded = rules.ignored(relative, directoryEntry);
                const item = {
                    path: relative,
                    directory: directoryEntry,
                    excluded: excluded,
                    reason: excluded ? rules.reasons(relative, directoryEntry) : 'Included'
                };
                entries.set(relative, item);
                items.push(item);
                if (directoryEntry && !excluded) await visit(full, depth + 1);
            }
        }
        await visit(root);
        await panel.webview.postMessage({
            type: 'state',
            root: path.basename(root),
            items: items,
            rules: rules.rules,
            respectGitignore: options.respectGitignore,
            truncated: items.length >= 3e3
        });
    }
    let pending = Promise.resolve();
    const subscription = panel.webview.onDidReceiveMessage(message => {
        pending = pending.then(async () => {
            try {
                if (!message || typeof message.type !== 'string') return;
                if (message.type === 'ready' || message.type === 'refresh') {
                    await refresh();
                    return;
                }
                if (message.type === 'git' && typeof message.value === 'boolean') {
                    await vscode.workspace.getConfiguration('markdownTree', uri).update('respectGitignore', message.value, vscode.workspace.getWorkspaceFolder(uri) ? vscode.ConfigurationTarget.WorkspaceFolder : vscode.ConfigurationTarget.Global);
                    await refresh();
                    return;
                }
                const ignoreFile = path.join(root, '.dirtreeignore');
                if (vscode.workspace.textDocuments.some(document => document.uri.fsPath === ignoreFile && document.isDirty)) throw new Error('Save your open .dirtreeignore file before changing rules here.');
                if (message.type === 'toggle' && entries.has(message.path)) {
                    const item = entries.get(message.path);
                    appendRules(root, item.excluded ? restorePatterns(item.path, item.directory) : [ literalPattern(item.path) + (item.directory ? '/' : '') ]);
                } else if (message.type === 'add' && typeof message.pattern === 'string') {
                    const pattern = message.pattern.trim();
                    if (!pattern || pattern.length > 4096 || /[\r\n\0]/.test(pattern) || pattern.startsWith('#')) throw new Error('Enter one valid ignore pattern (up to 4,096 characters).');
                    appendRules(root, [ pattern ]);
                } else if (message.type === 'remove' && typeof message.pattern === 'string') {
                    removeRule(root, message.pattern);
                } else return;
                await refresh();
            } catch (error) {
                vscode.window.showErrorMessage('Ignore manager: ' + error.message);
            }
        });
        return pending;
    });
    panel.onDidDispose(() => subscription.dispose());
    panel.webview.html = managerHtml(panel.webview, extensionUri);
}

module.exports = {
    openIgnoreManager: openIgnoreManager
};
