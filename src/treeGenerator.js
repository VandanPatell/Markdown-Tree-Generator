const fs = require("fs");
const path = require("path");

/**
 * Default folders/files that are always ignored
 */
const DEFAULT_IGNORES = new Set([
    ".git",
    ".dirtreeignore",
    "node_modules",
    "dist",
    "build",
    ".vscode",
    ".idea",
    "coverage",
    "__pycache__"
]);

/**
 * Generates a markdown tree for the given directory.
 * @param {string} rootPath
 * @returns {Promise<string>}
 */
async function generateTree(rootPath) {
    const ignoreSet = readIgnoreFile(rootPath);

    const output = [];
    output.push(`${path.basename(rootPath)}/`);
    walk(rootPath, rootPath, "", output, ignoreSet);
    return output.join("\n");
}

/**
 * Reads .dirtreeignore and combines with defaults
 */
function readIgnoreFile(rootPath) {
    const ignorePath = path.join(rootPath, ".dirtreeignore");
    const combinedIgnores = new Set(DEFAULT_IGNORES);

    if (fs.existsSync(ignorePath)) {
        const userIgnores = fs
            .readFileSync(ignorePath, "utf8")
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line.length > 0 && !line.startsWith("#"));

        userIgnores.forEach(item => combinedIgnores.add(item));
    }

    return combinedIgnores;
}

/**
 * Recursively walks the directory.
 */
function walk(rootPath, currentDir, prefix, output, ignoreRules) {

    let entries = fs.readdirSync(currentDir, { withFileTypes: true });

    entries = entries.filter(entry => {

        // Always skip .dirtreeignore
        if (entry.name === ".dirtreeignore") {
            return false;
        }

        const fullPath = path.join(currentDir, entry.name);
        const relativePath = path.relative(rootPath, fullPath).replace(/\\/g, "/");

        // Check ignore rules for both files and directories
        for (const rule of ignoreRules) {
            if (rule.startsWith("/")) {
                // Root-relative rule (e.g. /src/temp.js or /dist/)
                const target = rule.substring(1);
                if (relativePath === target || relativePath === target.replace(/\/$/, '')) {
                    return false;
                }
            } else {
                // Simple name match (e.g. "node_modules", "*.log", "config.json")
                if (entry.name === rule || rule === "*") {
                    return false;
                }
            }
        }

        return true;
    });

    // Sort: Directories first, then alphabetical
    entries.sort((a, b) => {
        if (a.isDirectory() && !b.isDirectory()) return -1;
        if (!a.isDirectory() && b.isDirectory()) return 1;
        return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    });

    entries.forEach((entry, index) => {
        const isLast = index === entries.length - 1;

        output.push(
            prefix +
            (isLast ? "└── " : "├── ") +
            entry.name + (entry.isDirectory() ? "/" : "")
        );

        if (entry.isDirectory()) {
            walk(
                rootPath,
                path.join(currentDir, entry.name),
                prefix + (isLast ? "    " : "│   "),
                output,
                ignoreRules
            );
        }
    });
}

module.exports = {
    generateTree
};