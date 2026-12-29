import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const names = Object.keys(require('../dist/index.js')).sort();

writeFileSync(new URL('index.mjs', dist), [
    "import core from './index.js';",
    '',
    'export const {',
    ...names.map(name => `    ${name},`),
    '} = core;',
    'export default core;',
    ''
].join('\n'));

writeFileSync(new URL('index.d.mts', dist), [
    "import core from './index.js';",
    '',
    "export * from './index.js';",
    'export default core;',
    ''
].join('\n'));
