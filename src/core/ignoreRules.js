const fs = require('fs');

const path = require('path');

const crypto = require('crypto');

const ignore = require('ignore');

const defaults = [ '.git', '.dirtreeignore', 'node_modules', 'dist', 'build', '.vscode', '.idea', 'coverage', '__pycache__' ];

function readOptional(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') return '';
        throw error;
    }
}

function createRules(root, options = {}) {
    const prefix = options.ignoreRoot ? path.relative(options.ignoreRoot, root).replace(/\\/g, '/') : '';
    root = options.ignoreRoot || root;
    const candidatePath = (relative, directory) => (prefix ? prefix + '/' : '') + relative + (directory ? '/' : '');
    const sources = [ {
        source: 'Default exclusion',
        content: defaults.join('\n')
    }, ...options.respectGitignore ? [ {
        source: '.gitignore',
        content: readOptional(path.join(root, '.gitignore'))
    } ] : [], {
        source: '.dirtreeignore',
        content: readOptional(path.join(root, '.dirtreeignore'))
    } ];
    const matcher = ignore();
    const rules = [];
    for (const { source: source, content: content } of sources) {
        for (const pattern of content.split(/\r?\n/)) {
            if (!pattern.trim() || pattern.startsWith('#')) continue;
            matcher.add(pattern);
            rules.push({
                source: source,
                pattern: pattern
            });
        }
    }
    return {
        rules: rules,
        ignored(relative, directory) {
            return matcher.ignores(candidatePath(relative, directory));
        },
        reasons(relative, directory) {
            const candidate = candidatePath(relative, directory);
            const accumulated = ignore();
            let reason;
            for (const rule of rules) {
                accumulated.add(rule.pattern);
                const excluded = accumulated.ignores(candidate);
                if (!excluded) reason = undefined; else if (!reason || !rule.pattern.startsWith('!') && ignore().add(rule.pattern).ignores(candidate)) reason = rule;
            }
            return reason ? reason.source + ': ' + reason.pattern : '';
        }
    };
}

function appendRules(root, patterns) {
    const file = path.join(root, '.dirtreeignore');
    const original = readOptional(file);
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    const content = original.split(/\r?\n/).filter(line => !patterns.includes(line)).join(eol);
    writeAtomic(file, content + (content && !content.endsWith('\n') ? eol : '') + patterns.join(eol) + eol);
}

function removeRule(root, pattern) {
    const file = path.join(root, '.dirtreeignore');
    const original = readOptional(file);
    const eol = original.includes('\r\n') ? '\r\n' : '\n';
    writeAtomic(file, original.split(/\r?\n/).filter(line => line !== pattern).join(eol));
}

// Stage a complete write first. Windows can deny replacement of an existing
// destination; copying the staged content also supports those filesystems.
function writeAtomic(file, content) {
    const temporary = file + '.' + crypto.randomBytes(8).toString('hex') + '.tmp';
    let mode = 438;
    try {
        mode = fs.statSync(file).mode;
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
    try {
        fs.writeFileSync(temporary, content, {
            flag: 'wx',
            mode: mode
        });
        try {
            fs.renameSync(temporary, file);
        } catch (error) {
            if (process.platform === 'win32' && [ 'EPERM', 'EACCES', 'EEXIST' ].includes(error.code)) fs.copyFileSync(temporary, file); else throw error;
        }
    } finally {
        try {
            fs.unlinkSync(temporary);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
    }
}

function literalPattern(relative) {
    return '/' + relative.replace(/[\\*?!#[\] ]/g, character => '\\' + character);
}

function restorePatterns(relative, directory) {
    const parts = relative.split('/');
    const result = parts.map((_, index) => '!' + literalPattern(parts.slice(0, index + 1).join('/')) + (index < parts.length - 1 || directory ? '/' : ''));
    if (directory) result.push('!' + literalPattern(relative) + '/**');
    return result;
}

module.exports = {
    createRules: createRules,
    appendRules: appendRules,
    removeRule: removeRule,
    literalPattern: literalPattern,
    restorePatterns: restorePatterns
};
