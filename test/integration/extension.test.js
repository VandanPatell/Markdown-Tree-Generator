const assert = require('node:assert/strict');

const vscode = require('vscode');

suite('Extension activation', () => {
    test('registers all public commands', async () => {
        const extension = vscode.extensions.getExtension('VandanSojitra.markdown-tree-generator');
        assert.ok(extension, 'Extension is available in the development host');
        await extension.activate();
        const commands = await vscode.commands.getCommands(true);
        for (const id of [ 'generate', 'copy', 'createIgnore', 'preview', 'manageIgnores' ]) {
            assert.ok(commands.includes('markdownTree.' + id), 'Missing command: ' + id);
        }
    });
});
