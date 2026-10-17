const vscode = require('vscode');

const { previewHtml: previewHtml } = require('../webviews/templates');

const { readTree: readTree, renderTree: renderTree } = require('../core/treeGenerator');

const { optionsFor: optionsFor, resolveFolder: resolveFolder } = require('../platform/workspace');

async function openTreePreview(uri, extensionUri) {
    uri = await resolveFolder(uri, false);
    if (!uri) return;
    let tree;
    try {
        tree = await readTree(uri.fsPath, optionsFor(uri));
    } catch (error) {
        vscode.window.showErrorMessage('Unable to preview tree: ' + error.message);
        return;
    }
    const editor = vscode.window.activeTextEditor;
    const target = editor && editor.document.languageId === 'markdown' ? editor : undefined;
    const insertion = target && target.selection.active;
    let insertionVersion = target && target.document.version;
    const panel = vscode.window.createWebviewPanel('markdownTree.preview', 'Directory Tree Preview', vscode.ViewColumn.Beside, {
        enableScripts: true,
        localResourceRoots: [ vscode.Uri.joinPath(extensionUri, 'media') ]
    });
    let excluded = [];
    const markdown = () => '```text\n' + renderTree(tree, excluded) + '\n```\n';
    const send = () => panel.webview.postMessage({
        tree: tree,
        excluded: excluded,
        markdown: markdown()
    });
    let pending = Promise.resolve();
    const subscription = panel.webview.onDidReceiveMessage(message => {
        pending = pending.then(async () => {
            try {
                if (!message || typeof message.type !== 'string') return;
                if (message.type === 'ready') await send();
                if (message.type === 'selection' && Array.isArray(message.excluded) && message.excluded.every(item => typeof item === 'string')) {
                    excluded = message.excluded;
                    await send();
                }
                if (message.type === 'refresh') {
                    tree = await readTree(uri.fsPath, optionsFor(uri));
                    await send();
                }
                if (message.type === 'manage') await vscode.commands.executeCommand('markdownTree.manageIgnores', uri);
                if (message.type === 'copy') {
                    await vscode.env.clipboard.writeText(markdown());
                    vscode.window.showInformationMessage('Markdown tree copied to clipboard.');
                }
                if (message.type === 'save') {
                    const destination = await vscode.window.showSaveDialog({
                        defaultUri: vscode.Uri.joinPath(uri, 'directory-tree.md'),
                        filters: {
                            Markdown: [ 'md' ]
                        }
                    });
                    if (destination) await vscode.workspace.fs.writeFile(destination, Buffer.from(markdown(), 'utf8'));
                }
                if (message.type === 'insert') {
                    if (!target || target.document.isClosed) {
                        vscode.window.showInformationMessage('Open a Markdown file before launching the preview to insert at its cursor.');
                        return;
                    }
                    if (target.document.version !== insertionVersion) throw new Error('The Markdown document changed. Reopen the preview at the desired cursor position before inserting.');
                    const success = await target.edit(builder => builder.insert(insertion, markdown()));
                    insertionVersion = target.document.version;
                    if (success) await vscode.window.showTextDocument(target.document, target.viewColumn); else vscode.window.showErrorMessage('Unable to insert the tree. Please try again.');
                }
            } catch (error) {
                vscode.window.showErrorMessage('Tree preview: ' + error.message);
            }
        });
        return pending;
    });
    panel.onDidDispose(() => subscription.dispose());
    panel.webview.html = previewHtml(panel.webview, extensionUri, Boolean(target));
}

module.exports = {
    openTreePreview: openTreePreview
};
