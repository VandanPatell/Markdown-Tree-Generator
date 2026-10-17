# Development

## Project layout

```text
src/
  extension.js          Command registration and lifecycle
  commands/             Generate/copy and Explorer selection actions
  core/                 Tree generation and ignore rules (no VS Code dependency)
  panels/               Preview and ignore manager host controllers
  platform/             VS Code settings and folder resolution
  webviews/             HTML templates and content security policy
media/                  Webview JavaScript and stylesheets
Icons/                  Marketplace icons
test/                   Unit and integration tests
.vscode/                Debug launch and build tasks
.github/workflows/      Continuous integration
docs/                   Development documentation
```

## Install and validate

Use Node.js 22 or newer and the VS Code version declared in package.json.

```sh
npm ci
npm run check
```

The check command runs strict linting, Node unit tests, and the production Webpack build. No VS Code download is required for unit tests.

- `npm run watch`: rebuild while developing.
- `npm run test:integration`: build and launch the VS Code test runner (downloads VS Code if needed).
- `npm pack --dry-run`: inspect the release file list without creating an archive.

## Debug locally

Open this project in VS Code and press F5 using **Run Extension**. Its pre-launch task builds the bundle. Open a sample project in the Extension Development Host and right-click a folder.

Verify collapse/expand and partial selection, copy/save/insert, exclusion/restore and custom rules, Git ignore toggle, multiple workspace folders, and refresh behavior. Include filenames with spaces and non-ASCII characters, a large folder, and a read-only ignore file.

## Architecture

Filesystem scans are asynchronous and bounded; symlink directories are not followed. Webviews load local scripts and styles under a restrictive content security policy and render filenames using textContent.

Panel messages are serialized to avoid overlapping refresh and edit operations. Ignore writes stage complete content before replacement; Windows filesystems that reject replacement use a copy fallback. Existing permissions, comments, and line endings are retained. Dirty editor buffers are protected from overwrite.

## Before release

1. Run `npm ci` and `npm run check` on a clean checkout.
2. Run `npm run test:integration` and the manual checks above.
3. Update CHANGELOG.md and set the intended version in package.json and package-lock.json.
4. Package with the VS Code extension packaging tool and inspect the VSIX before publishing.

Packaging runs `vscode:prepublish`, which performs the full check. Release files are limited to the bundle, webview assets, icons, license, README, and changelog. Generated bundles and source maps are not committed.
