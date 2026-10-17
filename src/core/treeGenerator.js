const fs = require('fs');

const path = require('path');

const { createRules: createRules } = require('./ignoreRules');

async function generateTree(rootPath, options = {}) {
    return renderTree(await readTree(rootPath, options));
}

async function readTree(rootPath, options = {}) {
    const rules = createRules(rootPath, options);
    let count = 0;
    const limit = options.maxEntries || 1e4;
    async function visit(directory, depth = 0) {
        if (depth > 100) throw new Error('Folder nesting exceeds 100 levels. Add an exclusion to reduce the tree.');
        const entries = (await fs.promises.readdir(directory, {
            withFileTypes: true
        })).filter(entry => !rules.ignored(path.relative(rootPath, path.join(directory, entry.name)).replace(/\\/g, '/'), entry.isDirectory())).sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name, undefined, {
            sensitivity: 'base'
        }));
        const nodes = [];
        for (const entry of entries) {
            if (++count > limit) throw new Error(`Tree exceeds ${limit.toLocaleString()} entries. Add exclusions or select a smaller folder.`);
            const fullPath = path.join(directory, entry.name);
            nodes.push({
                name: entry.name,
                path: path.relative(rootPath, fullPath).replace(/\\/g, '/'),
                directory: entry.isDirectory(),
                children: entry.isDirectory() ? await visit(fullPath, depth + 1) : []
            });
        }
        return nodes;
    }
    return {
        name: path.basename(rootPath) || rootPath,
        children: await visit(rootPath)
    };
}

function renderTree(tree, excluded = []) {
    const ignored = new Set(excluded);
    const lines = [ tree.name + '/' ];
    function visit(children, prefix) {
        const visible = children.filter(node => !ignored.has(node.path));
        visible.forEach((node, index) => {
            const last = index === visible.length - 1;
            lines.push(prefix + (last ? '└── ' : '├── ') + node.name + (node.directory ? '/' : ''));
            visit(node.children, prefix + (last ? '    ' : '│   '));
        });
    }
    visit(tree.children, '');
    return lines.join('\n');
}

module.exports = {
    generateTree: generateTree,
    readTree: readTree,
    renderTree: renderTree
};
