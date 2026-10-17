const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('release manifest and lockfile agree and include webview resources', () => {
    const root = path.resolve(__dirname, '../..');
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
    assert.deepEqual(lock.packages[''].dependencies, manifest.dependencies);
    assert.deepEqual(lock.packages[''].devDependencies, manifest.devDependencies);
    assert.equal(lock.version, manifest.version);
    assert.equal(manifest.main, './dist/extension.js');
    assert.ok(manifest.scripts['vscode:prepublish']);
    assert.ok(manifest.files.includes('media/**'));
    assert.equal(fs.existsSync(path.join(root, '.vscodeignore')), false, 'Use one packaging allowlist');
    for (const file of ['media/preview.js', 'media/preview.css', 'media/ignore-manager.js', 'media/ignore-manager.css', 'LICENSE']) {
        assert.ok(fs.statSync(path.join(root, file)).isFile(), 'Missing release asset: ' + file);
    }
});
