const vscode = require('vscode');

const { generateMarkdownTree: generateMarkdownTree } = require('./commands/generateTree');

const { addExclusions: addExclusions } = require('./commands/addExclusions');

const { openTreePreview: openTreePreview } = require('./panels/treePreview');

const { openIgnoreManager: openIgnoreManager } = require('./panels/ignoreManager');

function activate(context) {
    const commands = {
        'markdownTree.generate': uri => generateMarkdownTree(uri, false),
        'markdownTree.copy': uri => generateMarkdownTree(uri, true),
        'markdownTree.createIgnore': addExclusions,
        'markdownTree.preview': uri => openTreePreview(uri, context.extensionUri),
        'markdownTree.manageIgnores': uri => openIgnoreManager(uri, context.extensionUri)
    };
    for (const [id, handler] of Object.entries(commands)) {
        context.subscriptions.push(vscode.commands.registerCommand(id, async (...args) => {
            try {
                await handler(...args);
            } catch (error) {
                vscode.window.showErrorMessage('Markdown Tree Generator: ' + error.message);
            }
        }));
    }
}

function deactivate() {}

module.exports = {
    activate: activate,
    deactivate: deactivate
};
