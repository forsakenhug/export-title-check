import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {check} from './check.mjs';
import assert from 'node:assert/strict';
const source=readFileSync(process.argv[2],'utf8');
const exportFn=source.match(/^function exportQuotes\(\) \{[\s\S]*?^\}/m)?.[0];
const oldPattern=String.raw`title.replace(/[^\w-]+/g, '_')`;
if (!exportFn || !exportFn.includes(oldPattern)) throw new Error('Cannot locate the pinned export function');
const titles=['שלום','שָׁלוֹם','किताब','日本語','Cafe\u0301 da manhã','Test Book 7'];
const changes=[exportFn,
  exportFn.replace(oldPattern,String.raw`title.replace(/[^\p{L}\p{N}-]+/gu, '_')`),
  exportFn.replace(oldPattern,String.raw`title.normalize('NFC').replace(/[^\p{L}\p{N}\p{M}-]+/gu, '_')`)
];
const run=src=>titles.map(title=>{
  let actual=null;
  const ctx=vm.createContext({activeBook:{title}, savedAnnotations:[], Blob,
    saveFile(blob,name){assert.equal(blob.type,'text/markdown'); actual=name;}});
  new vm.Script(src+'\nexportQuotes()').runInContext(ctx,{timeout:500});
  assert.match(actual,/^everyread-quotes-.*\.md$/u);
  return {title,stem:actual.slice(17,-3)};
});
const results=changes.map(c=>{const rows=run(c); return {rows,findings:check(rows)};});
assert.equal(results[0].findings.filter(f=>f.kind==='changed_title_text').length,5);
assert.equal(results[0].findings.filter(f=>f.kind==='shared_stem').length,1);
assert.equal(results[1].findings.filter(f=>f.kind==='changed_title_text').length,3);
assert.deepEqual(results[2].findings,[]);
console.log(JSON.stringify(results,null,2));
