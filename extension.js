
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

	const disposable = vscode.commands.registerCommand(
		"markdownTree.generate",
		async (uri) => {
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

			const doc = await vscode.workspace.openTextDocument({
				language: "markdown",
				content: markdown
			});

			vscode.window.showTextDocument(doc);

		});

	context.subscriptions.push(disposable);

}

function deactivate() { }

module.exports = {
	activate,
	deactivate
};