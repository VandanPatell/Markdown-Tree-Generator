const fs = require("fs");
const path = require("path");

/**
 * Generates a markdown tree for the given directory.
 * @param {string} rootPath
 * @returns {Promise<string>}
 */
async function generateTree(rootPath) {

    const ignoreSet = readIgnoreFile(rootPath);

    const output = [];

    output.push("# Directory Tree");
    output.push("");
    output.push("```text");
    output.push(`${path.basename(rootPath)}/`);

    walk(rootPath, rootPath, "", output, ignoreSet);

    output.push("```");

    return output.join("\n");
}

/**
 * Reads .dirtreeignore
 * Returns Set<string>
 */
function readIgnoreFile(rootPath) {

    const ignorePath = path.join(rootPath, ".dirtreeignore");

    if (!fs.existsSync(ignorePath)) {
        return [];
    }

    return fs
        .readFileSync(ignorePath, "utf8")
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .filter(line => !line.startsWith("#"));

}

/**
 * Recursively walks the directory.
 */
function walk(rootPath, currentDir, prefix, output, ignoreRules) {

    let entries = fs.readdirSync(currentDir, {
        withFileTypes: true
    });

    entries = entries.filter(entry => {

        if (entry.name === ".dirtreeignore") {
            return false;
        }

        const fullPath = path.join(currentDir, entry.name);

        const relativePath = path
            .relative(rootPath, fullPath)
            .replace(/\\/g, "/");

        if (entry.isDirectory()) {

            for (const rule of ignoreRules) {

                // Root-relative rule
                if (rule.startsWith("/")) {

                    const target = rule.substring(1);

                    if (relativePath === target) {
                        return false;
                    }

                }
                else {

                    // Ignore any directory with this name
                    if (entry.name === rule) {
                        return false;
                    }

                }

            }

        }

        return true;

    });

    entries.sort((a, b) => {

        if (a.isDirectory() && !b.isDirectory()) return -1;
        if (!a.isDirectory() && b.isDirectory()) return 1;

        return a.name.localeCompare(
            b.name,
            undefined,
            {
                sensitivity: "base"
            }
        );

    });

    entries.forEach((entry, index) => {

        const isLast = index === entries.length - 1;

        output.push(
            prefix +
            (isLast ? "└── " : "├── ") +
            entry.name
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