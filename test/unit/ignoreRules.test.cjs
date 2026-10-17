const { test: test } = require('node:test');

const assert = require('node:assert/strict');

const fs = require('node:fs');

const os = require('node:os');

const path = require('node:path');

const { createRules: createRules, appendRules: appendRules, removeRule: removeRule, literalPattern: literalPattern, restorePatterns: restorePatterns } = require('../../src/core/ignoreRules');

const { generateTree: generateTree } = require('../../src/core/treeGenerator');

test('ignore rules support globbing, anchored paths, Git, restore, and repeated toggles', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ignore-manager-'));
    try {
        fs.writeFileSync(path.join(root, '.dirtreeignore'), '# Keep this comment\n*.log\n/root.txt\n');
        fs.writeFileSync(path.join(root, '.gitignore'), 'private/\n');
        let rules = createRules(root);
        assert.equal(rules.ignored('nested/debug.log', false), true);
        assert.equal(rules.ignored('root.txt', false), true);
        assert.equal(rules.ignored('nested/root.txt', false), false);
        assert.equal(rules.ignored('private', true), false);
        rules = createRules(root, {
            respectGitignore: true
        });
        assert.equal(rules.ignored('private', true), true);
        assert.equal(rules.reasons('private', true), '.gitignore: private/');
        assert.equal(rules.reasons('node_modules', true), 'Default exclusion: node_modules');
        appendRules(root, restorePatterns('node_modules', true));
        assert.equal(createRules(root).ignored('node_modules', true), false);
        appendRules(root, [ '/node_modules/' ]);
        assert.equal(createRules(root).ignored('node_modules', true), true);
        appendRules(root, restorePatterns('node_modules', true));
        assert.equal(createRules(root).ignored('node_modules', true), false);
        appendRules(root, [ literalPattern('a[b].txt') ]);
        assert.equal(createRules(root).ignored('a[b].txt', false), true);
        assert.equal(createRules(root).ignored('ab.txt', false), false);
        removeRule(root, '*.log');
        assert.equal(createRules(root).ignored('debug.log', false), false);
        assert.ok(fs.readFileSync(path.join(root, '.dirtreeignore'), 'utf8').startsWith('# Keep this comment'));
        fs.mkdirSync(path.join(root, 'private'));
        assert.ok((await generateTree(root)).includes('private/'));
        assert.equal((await generateTree(root, {
            respectGitignore: true
        })).includes('private/'), false);
        fs.mkdirSync(path.join(root, 'src'));
        fs.writeFileSync(path.join(root, 'src', 'debug.log'), '');
        appendRules(root, [ '*.log' ]);
        assert.equal((await generateTree(path.join(root, 'src'), {
            ignoreRoot: root
        })).includes('debug.log'), false);
        fs.writeFileSync(path.join(root, '.dirtreeignore'), '# Preserve CRLF\r\n*.log\r\n');
        appendRules(root, [ '/other.txt' ]);
        removeRule(root, '*.log');
        const content = fs.readFileSync(path.join(root, '.dirtreeignore'), 'utf8');
        assert.equal(content, '# Preserve CRLF\r\n/other.txt\r\n');
        assert.equal(fs.readdirSync(root).some(name => name.endsWith('.tmp')), false);
    } finally {
        fs.rmSync(root, {
            recursive: true,
            force: true
        });
    }
});
