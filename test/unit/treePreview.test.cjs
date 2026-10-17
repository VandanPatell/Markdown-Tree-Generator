const { test: test } = require('node:test');

const assert = require('node:assert/strict');

const fs = require('node:fs');

const os = require('node:os');

const path = require('node:path');

const { generateTree: generateTree, readTree: readTree, renderTree: renderTree } = require('../../src/core/treeGenerator');

test('preview matches generated tree and preserves ignore rules', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tree-preview-'));
    try {
        fs.mkdirSync(path.join(root, 'src'));
        fs.mkdirSync(path.join(root, 'node_modules'));
        fs.writeFileSync(path.join(root, 'src', 'index.js'), '');
        fs.writeFileSync(path.join(root, 'README.md'), '');
        fs.writeFileSync(path.join(root, 'secret.txt'), '');
        fs.writeFileSync(path.join(root, '.dirtreeignore'), 'secret.txt\n');
        const tree = await readTree(root);
        assert.equal(renderTree(tree), await generateTree(root));
        assert.equal(renderTree(tree).includes('secret.txt'), false);
        assert.equal(renderTree(tree).includes('node_modules'), false);
        assert.equal(renderTree(tree, [ 'src' ]), tree.name + '/\n└── README.md');
        assert.equal(renderTree(tree, [ 'src/index.js' ]), tree.name + '/\n├── src/\n└── README.md');
        assert.equal(renderTree(tree, [ 'src', 'README.md' ]), tree.name + '/');
        await assert.rejects(readTree(root, {
            maxEntries: 1
        }), /Add exclusions or select a smaller folder/);
    } finally {
        fs.rmSync(root, {
            recursive: true,
            force: true
        });
    }
});
