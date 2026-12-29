const assert = require('node:assert/strict');
const core = require('@resilientmq/core');

async function main() {
    const esm = await import('@resilientmq/core');
    const names = Object.keys(core);

    assert.ok(names.includes('ResilientConsumer'));
    assert.deepEqual(Object.keys(esm).filter(name => name !== 'default').sort(), [...names].sort());
    for (const name of names) assert.equal(esm[name], core[name], name);
    assert.equal(esm.default, core);

    esm.setLogLevel('debug');
    assert.equal(core.isLogLevelEnabled('debug'), true);
    assert.ok(new esm.IgnoredEventError() instanceof core.IgnoredEventError);
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
