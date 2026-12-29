const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, 'node_modules', '@resilientmq', 'core');
const files = fs.readdirSync(root, {withFileTypes: true});

function walk(directory) {
    return fs.readdirSync(path.join(root, directory), {withFileTypes: true}).flatMap(entry => {
        const relative = `${directory}/${entry.name}`;
        return entry.isDirectory() ? walk(relative) : [relative];
    });
}

const published = files.flatMap(entry => entry.isDirectory() ? walk(entry.name) : [entry.name]);
const specifiers = new Map();
for (const file of published) {
    specifiers.set(file, file);
    if (!file.startsWith('dist/') || !file.endsWith('.js')) continue;
    specifiers.set(file.slice(0, -'.js'.length), file);
    if (file.endsWith('/index.js')) specifiers.set(file.slice(0, -'/index.js'.length), file);
}

assert.ok(specifiers.has('dist/types'));
for (const [specifier, file] of specifiers) {
    assert.equal(require.resolve(`@resilientmq/core/${specifier}`), path.join(root, file), specifier);
}
