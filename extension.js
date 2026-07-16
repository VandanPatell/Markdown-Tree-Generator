
// // The module 'vscode' contains the VS Code extensibility API
// // Import the module and reference it with the alias vscode in your code below
// const vscode = require('vscode');

// // This method is called when your extension is activated
// // Your extension is activated the very first time the command is executed

// /**
//  * @param {vscode.ExtensionContext} context
//  */
// function activate(context) {

// 	// Use the console to output diagnostic information (console.log) and errors (console.error)
// 	// This line of code will only be executed once when your extension is activated
// 	console.log('Congratulations, your extension "markdown-tree-generator" is now active!');

// 	// The command has been defined in the package.json file
// 	// Now provide the implementation of the command with  registerCommand
// 	// The commandId parameter must match the command field in package.json
// 	const disposable = vscode.commands.registerCommand('markdown-tree-generator.helloWorld', function () {
// 		// The code you place here will be executed every time your command is executed

// 		// Display a message box to the user
// 		vscode.window.showInformationMessage('Hello World from Markdown Tree generator!');
// 	});

// 	context.subscriptions.push(disposable);
// }

// // This method is called when your extension is deactivated
// function deactivate() {}

// module.exports = {
// 	activate,
// 	deactivate
// }


// ~~~~~~~~~~~~~~~~~~~~~~~~~~ Updated Code ~~~~~~~~~~~~~~~~~~~~~~~~~~

const vscode = require("vscode");
const { generateTree } = require("./src/treeGenerator");

function activate(context) {

    // Generate Markdown Tree Command
    const generateDisposable = vscode.commands.registerCommand(
        "markdownTree.generate",
        async (uri) => {
            await generateMarkdownTree(uri, false);
        });

    // Copy Markdown Tree to Clipboard Command
    const copyDisposable = vscode.commands.registerCommand(
        "markdownTree.copy",
        async (uri) => {
            await generateMarkdownTree(uri, true);
        });

    // Add this along with your other commands
    const createIgnoreDisposable = vscode.commands.registerCommand(
        "markdownTree.createIgnore",
        async (uri, selectedUris) => {
            try {
                let itemsToIgnore = [];

                // Handle multiple selection
                const uris = selectedUris || (uri ? [uri] : []);

                if (uris.length === 0) {
                    vscode.window.showErrorMessage("No files or folders selected.");
                    return;
                }

                // Get workspace root
                const workspaceFolders = vscode.workspace.workspaceFolders;
                if (!workspaceFolders || workspaceFolders.length === 0) {
                    vscode.window.showErrorMessage("Please open a workspace folder first.");
                    return;
                }

                const rootUri = workspaceFolders[0].uri;
                const rootPath = rootUri.fsPath;

                // Read existing .dirtreeignore to avoid duplicates
                const ignoreUri = vscode.Uri.joinPath(rootUri, '.dirtreeignore');
                const existingIgnores = new Set();

                try {
                    const file = await vscode.workspace.fs.readFile(ignoreUri);
                    const content = Buffer.from(file).toString('utf8');
                    content.split(/\r?\n/)
                        .map(line => line.trim())
                        .filter(line => line.length > 0 && !line.startsWith('#'))
                        .forEach(line => existingIgnores.add(line));
                } catch (e) {
                    // File doesn't exist - that's okay
                }

                // Process selected items
                for (const selectedUri of uris) {
                    const fullPath = selectedUri.fsPath;
                    let relativePath = vscode.workspace.asRelativePath(fullPath, false);

                    // Add trailing slash for directories
                    const stat = await vscode.workspace.fs.stat(selectedUri);
                    // if (stat.type === vscode.FileType.Directory) {
                    //     relativePath = relativePath.replace(/\/?$/, '/') + '/';
                    // }

                    // Add only if not already ignored
                    if (!existingIgnores.has(relativePath)) {
                        itemsToIgnore.push(relativePath);
                        // existingIgnores.add(relativePath); // Prevent duplicates in same operation
                    }
                }

                if (itemsToIgnore.length === 0) {
                    vscode.window.showInformationMessage("All selected items are already in .dirtreeignore.");
                    return;
                }

                const newContent = itemsToIgnore.join('\n');

                let finalContent = '';
                if (existingIgnores.size > itemsToIgnore.length) {
                    // Rebuild from existing + new
                    finalContent = Array.from(existingIgnores).join('\n') + '\n' + newContent;
                } else {
                    finalContent = newContent;
                }

                await vscode.workspace.fs.writeFile(
                    ignoreUri,
                    Buffer.from(finalContent.trim() + '\n', 'utf8')
                );

                vscode.window.showInformationMessage(
                    `✅ Added ${itemsToIgnore.length} new item(s) to .dirtreeignore`
                );

            } catch (error) {
                console.error(error);
                vscode.window.showErrorMessage("Failed to create/update .dirtreeignore: " + error.message);
            }
        });


    context.subscriptions.push(generateDisposable);
    context.subscriptions.push(copyDisposable);
    context.subscriptions.push(createIgnoreDisposable);
}

async function generateMarkdownTree(uri, copyToClipboard = false) {
    try {
        let folderPath;

        if (uri && uri.fsPath) {
            // Invoked from Explorer context menu
            folderPath = uri.fsPath;
        } else {
            // Invoked from Command Palette
            const folders = vscode.workspace.workspaceFolders;
            if (!folders || folders.length === 0) {
                vscode.window.showErrorMessage("Please open a folder first.");
                return;
            }
            folderPath = folders[0].uri.fsPath;
        }

        const markdown = await generateTree(folderPath);

        if (copyToClipboard) {
            await vscode.env.clipboard.writeText(markdown);
            vscode.window.showInformationMessage("✅ Markdown Tree copied to clipboard!");
        } else {
            // Open in new editor
            const doc = await vscode.workspace.openTextDocument({
                language: "markdown",
                content: markdown
            });
            await vscode.window.showTextDocument(doc);
        }

    } catch (error) {
        console.error(error);
        vscode.window.showErrorMessage(`Failed to generate tree: ${error.message}`);
    }
}

function deactivate() { }

module.exports = {
    activate,
    deactivate
};