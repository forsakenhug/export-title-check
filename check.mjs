import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const textKey = s => (s.normalize('NFC').match(/[\p{L}\p{N}\p{M}]/gu) ?? []).join('');
export function check(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Expected a nonempty array of title/stem pairs');
  const groups = new Map(), findings = [];
  rows.forEach(({title, stem}, index) => {
    if (typeof title !== 'string' || typeof stem !== 'string') throw new Error('Each row needs a string title and stem');
    const source = title.normalize('NFC'), output = stem.normalize('NFC');
    if (textKey(source) && textKey(source) !== textKey(output)) findings.push({kind:'changed_title_text',index,title,stem});
    const list = groups.get(output) ?? [];
    list.push({index,source});
    groups.set(output,list);
  });
  for (const [stem,list] of groups) {
    if (new Set(list.map(x=>x.source)).size > 1) findings.push({kind:'shared_stem',stem,indices:list.map(x=>x.index)});
  }
  return findings;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 3) throw new Error('Usage: node check.mjs <pairs.json>');
    const findings = check(JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/u, '')));
    console.log(JSON.stringify({findings},null,2));
    process.exitCode = findings.length ? 1 : 0;
  } catch(err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}
