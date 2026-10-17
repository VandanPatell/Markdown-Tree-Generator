const vscode = require('vscode');

async function addExclusions(uri, selectedUris) {
    try {
        const uris = selectedUris || (uri ? [ uri ] : []);
        if (!uris.length) return;
        const { appendRules: appendRules, literalPattern: literalPattern } = require('../core/ignoreRules');
        const groups = new Map;
        for (const item of uris) {
            const folder = vscode.workspace.getWorkspaceFolder(item);
            if (!folder) throw new Error('Open the selected items in a workspace first.');
            const relative = require('path').relative(folder.uri.fsPath, item.fsPath).split(require('path').sep).join('/');
            if (!relative) throw new Error('Choose files or subfolders rather than the workspace root.');
            const ignoreFile = vscode.Uri.joinPath(folder.uri, '.dirtreeignore');
            if (vscode.workspace.textDocuments.some(document => document.uri.toString() === ignoreFile.toString() && document.isDirty)) throw new Error('Save .dirtreeignore before adding exclusions.');
            const stat = await vscode.workspace.fs.stat(item);
            const patterns = groups.get(folder.uri.fsPath) || [];
            patterns.push(literalPattern(relative) + (stat.type === vscode.FileType.Directory ? '/' : ''));
            groups.set(folder.uri.fsPath, patterns);
        }
        for (const [root, patterns] of groups) appendRules(root, [ ...new Set(patterns) ]);
        vscode.window.showInformationMessage('Selected items added to .dirtreeignore.');
    } catch (error) {
        vscode.window.showErrorMessage('Unable to add exclusions: ' + error.message);
    }
}

module.exports = {
    addExclusions: addExclusions
};
