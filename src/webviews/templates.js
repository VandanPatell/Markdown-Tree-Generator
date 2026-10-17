const crypto = require('crypto');

const vscode = require('vscode');

function previewHtml(webview, extensionUri, canInsert) {
    const assets = vscode.Uri.joinPath(extensionUri, 'media');
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(assets, 'preview.css'));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(assets, 'preview.js'));
    const nonce = crypto.randomBytes(16).toString('hex');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<link rel="stylesheet" href="${styleUri}"></head><body><h1>Directory Tree Preview</h1>\n<p class="hint">Expand folders with the arrow; use checkboxes to choose what to include. Existing ignore rules are applied. These selections only affect this preview.</p>\n<div class="toolbar"><button id="all">Select all</button><button id="none">Deselect all</button><button id="refresh">Refresh files</button><button id="manage">Manage exclusions</button><button id="copy">Copy Markdown</button><button id="save">Save…</button><button id="insert" ${canInsert ? '' : 'disabled'}>Insert into Markdown</button></div>\n<p class="hint">${canInsert ? 'Insert uses the cursor position in the Markdown editor that opened this preview.' : 'To enable insertion, open a Markdown file before launching this preview.'}</p>\n<div class="columns"><section aria-label="Files and folders"><h2 id="root">Files and folders</h2><ul id="files"></ul><p id="empty" hidden>No files match the current ignore rules.</p></section><section><h2>Markdown preview</h2><pre id="output" aria-live="polite"></pre></section></div>\n<script nonce="${nonce}" src="${scriptUri}"><\/script></body></html>`;
}

function managerHtml(webview, extensionUri) {
    const assets = vscode.Uri.joinPath(extensionUri, 'media');
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(assets, 'ignore-manager.css'));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(assets, 'ignore-manager.js'));
    const nonce = crypto.randomBytes(16).toString('hex');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src ${webview.cspSource};">\n<link rel="stylesheet" href="${styleUri}"></head><body>\n<h1>Visual Ignore Manager</h1><p id="root"></p><p class="hint">Changes are saved to .dirtreeignore immediately. Restore adds an inclusion override. Excluded folders are shown as a single item; restore a folder to inspect its contents.</p>\n<div class="bar"><label><input id="git" type="checkbox"> Respect root .gitignore</label><button id="refresh">Refresh</button></div>\n<form id="add" class="bar"><input id="pattern" aria-label="Ignore pattern" placeholder="Add a pattern, e.g. *.log or /temp/" required><button>Add exclusion</button></form>\n<div class="bar"><input id="search" type="search" aria-label="Search files and rules" placeholder="Search files, reasons, or rules"><select id="filter" aria-label="Filter files"><option value="excluded">Excluded items</option><option value="all">All items</option><option value="included">Included items</option></select></div>\n<p id="count" role="status"></p><ul id="items"></ul><h2>Rules</h2><p class="hint">Remove custom rules below. Built-in and Git rules can be overridden using Restore. Git files are never edited.</p><ul id="rules"></ul>\n<script nonce="${nonce}" src="${scriptUri}"><\/script></body></html>`;
}

module.exports = {
    previewHtml: previewHtml,
    managerHtml: managerHtml
};
