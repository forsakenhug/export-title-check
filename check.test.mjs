import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,rmdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {check} from './check.mjs';

const row = (title,stem) => ({title,stem});
test('Hebrew and Japanese do not collapse to one underscore', () => {
  assert.deepEqual(check([row('שלום','_'),row('日本語','_')]).map(f=>f.kind),['changed_title_text','changed_title_text','shared_stem']);
});
test('Hebrew niqqud is still meaningful when the letters survive', () => {
  assert.deepEqual(check([row('שָׁלוֹם','ש_לו_ם')]).map(f=>f.kind),['changed_title_text']);
});
test('Hindi vowel signs survive', () => {
  assert.equal(check([row('किताब','क_त_ब')]).length,1);
  assert.equal(check([row('किताब','किताब')]).length,0);
});
test('canonical equivalents and spacing changes are allowed', () => {
  assert.deepEqual(check([row('Cafe\u0301 da manhã','Café_da-manhã'),row('Café da manhã','Café_da-manhã')]),[]);
});
test('case changes are detected by the preserve-text contract', () => {
  assert.equal(check([row('Title','title')])[0].kind,'changed_title_text');
});
test('punctuation-only titles allow fallback', () => {
  assert.deepEqual(check([row('…','book')]),[]);
});
test('a collision reported independently of character loss', () => {
  assert.deepEqual(check([row('One Two','One_Two'),row('One-Two','One_Two')]),[{kind:'shared_stem',stem:'One_Two',indices:[0,1]}]);
});
test('no fixtures is a usage error', () => assert.throws(()=>check([])));
test('CLI distinguishes failure, success and invalid input', () => {
  const dir=mkdtempSync(join(tmpdir(),'title-check-'));
  try {
    const src=join(dir,'fixture.json');
    const run = data => {writeFileSync(src,JSON.stringify(data),'utf8');return spawnSync(process.execPath,['check.mjs',src],{encoding:'utf8'});};
    assert.equal(run([row('שלום','שלום')]).status,0);
    const failure=run([row('שלום','_')]); assert.equal(failure.status,1); assert.equal(JSON.parse(failure.stdout).findings[0].kind,'changed_title_text');
    assert.equal(run([]).status,2);
  } finally {rmSync(join(dir,'fixture.json'),{force:true});rmdirSync(dir);}
});
