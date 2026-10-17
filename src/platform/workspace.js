const vscode = require('vscode');

const path = require('path');

async function resolveFolder(uri, workspaceRoot = false) {
    if (uri && workspaceRoot) uri = vscode.workspace.getWorkspaceFolder(uri)?.uri || uri;
    if (!uri) {
        const folders = vscode.workspace.workspaceFolders || [];
        if (folders.length === 1) uri = folders[0].uri; else if (folders.length > 1) {
            const choice = await vscode.window.showQuickPick(folders.map(folder => ({
                label: folder.name,
                uri: folder.uri
            })), {
                placeHolder: 'Choose a workspace folder'
            });
            if (!choice) return;
            uri = choice.uri;
        } else {
            const selected = await vscode.window.showOpenDialog({
                canSelectFiles: false,
                canSelectFolders: true,
                canSelectMany: false
            });
            if (!selected) return;
            uri = selected[0];
        }
    }
    if (uri.scheme !== 'file') throw new Error('This command requires a local filesystem folder.');
    const stat = await vscode.workspace.fs.stat(uri);
    if (!(stat.type & vscode.FileType.Directory)) uri = vscode.Uri.file(path.dirname(uri.fsPath));
    return uri;
}

function optionsFor(uri) {
    return {
        respectGitignore: vscode.workspace.getConfiguration('markdownTree', uri).get('respectGitignore', false),
        ignoreRoot: vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath
    };
}

module.exports = {
    optionsFor: optionsFor,
    resolveFolder: resolveFolder
};
