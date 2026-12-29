import assert from 'node:assert/strict';
import {execFileSync, execSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));
let project;

function run(command, args, options) {
    try {
        execFileSync(command, args, {stdio: 'pipe', ...options});
    } catch (error) {
        throw new Error(`${error.message}\n${error.stdout}\n${error.stderr}`);
    }
}

function link(dependency) {
    const target = path.join(project, 'node_modules', dependency);
    mkdirSync(path.dirname(target), {recursive: true});
    symlinkSync(realpathSync(path.join(repository, 'node_modules', dependency)), target, 'junction');
}

before(() => {
    project = realpathSync(mkdtempSync(path.join(tmpdir(), 'resilientmq-package-')));
    execSync(`npm pack --pack-destination "${project}"`, {cwd: repository, stdio: 'pipe'});
    const tarball = readdirSync(project).find(file => file.endsWith('.tgz'));
    run('tar', ['-xzf', tarball], {cwd: project});
    mkdirSync(path.join(project, 'node_modules', '@resilientmq'), {recursive: true});
    renameSync(path.join(project, 'package'), path.join(project, 'node_modules', '@resilientmq', 'core'));
    for (const dependency of ['amqplib', '@types/node', 'undici-types']) link(dependency);
    cpSync(path.join(repository, 'test', 'package', 'fixtures'), project, {recursive: true});
});

after(() => rmSync(project, {recursive: true, force: true}));

test('jsr.json declares the version of package.json', () => {
    const read = file => JSON.parse(readFileSync(path.join(repository, file), 'utf8'));
    assert.equal(read('jsr.json').version, read('package.json').version);
});

test('require and import share one implementation', () => {
    run(process.execPath, ['consumer.cjs'], {cwd: project});
    run(process.execPath, ['consumer.mjs'], {cwd: project});
});

test('every published file stays importable by path', () => {
    run(process.execPath, ['deep-paths.cjs'], {cwd: project});
});

const compilations = {
    node16: ['--module', 'node16', '--moduleResolution', 'node16', 'types.mts', 'types.cts'],
    bundler: ['--module', 'esnext', '--moduleResolution', 'bundler', 'types.mts'],
    node10: ['--module', 'commonjs', '--moduleResolution', 'node10', '--ignoreDeprecations', '6.0', 'types.cts']
};

for (const [name, args] of Object.entries(compilations)) {
    test(`declarations type-check with ${name} resolution`, () => {
        const compiler = path.join(repository, 'node_modules', 'typescript', 'bin', 'tsc');
        run(process.execPath, [compiler, '--noEmit', '--strict', '--target', 'es2022', '--types', 'node', ...args], {cwd: project});
    });
}
