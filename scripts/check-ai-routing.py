#!/usr/bin/env python3
from pathlib import Path
import json,re
root=Path(__file__).resolve().parent.parent
lock=json.loads((root/'.agents/SKILLS.lock.json').read_text())
skills=lock['skills']; names={s['name'] for s in skills}
assert len(skills)==len(names)==54
assert sum(s['source']=='marketingskills' for s in skills)==53
assert {'unslop','product-marketing','ad-creative','conversion-tracking','pricing','cro','seo-audit','prospecting'} <= names
for s in skills:
 assert re.fullmatch(r'[0-9a-f]{40}',s['commit'])
 assert all(re.fullmatch(r'[0-9a-f]{64}',f['sha256']) and '..' not in Path(f['path']).parts for f in s['files'])
 assert 'SKILL.md' in {f['path'] for f in s['files']}
for line in (root/'.agents/ROUTING.md').read_text().splitlines():
 if line.startswith('- '):
  assert set(line.split(': ',1)[1].split(', ')) <= names,line
ctx=(root/'.agents/product-marketing.md').read_text()
assert 'Bring your people. We’ll bring the Doggone Good Time.' in ctx
assert '$900' in ctx
print(f'Routing validated: {len(names)} named skills, {sum(len(s["files"]) for s in skills)} source files, all routes resolve.')
