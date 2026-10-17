const vscode = require('vscode');

const { generateTree: generateTree } = require('../core/treeGenerator');

const { optionsFor: optionsFor, resolveFolder: resolveFolder } = require('../platform/workspace');

async function generateMarkdownTree(uri, copyToClipboard = false) {
    try {
        uri = await resolveFolder(uri);
        if (!uri) return;
        const folderPath = uri.fsPath;
        const markdown = await generateTree(folderPath, optionsFor(vscode.Uri.file(folderPath)));
        if (copyToClipboard) {
            await vscode.env.clipboard.writeText(markdown);
            vscode.window.showInformationMessage('✅ Markdown Tree copied to clipboard!');
        } else {
            // Open in new editor
            const doc = await vscode.workspace.openTextDocument({
                language: 'markdown',
                content: markdown
            });
            await vscode.window.showTextDocument(doc);
        }
    } catch (error) {
        console.error(error);
        vscode.window.showErrorMessage(`Failed to generate tree: ${error.message}`);
    }
}

module.exports = {
    generateMarkdownTree: generateMarkdownTree
};
