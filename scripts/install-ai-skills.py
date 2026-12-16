#!/usr/bin/env python3
"""Install the reviewed Four Dogs Agent Skills lock; no dependency scripts run."""
import argparse, hashlib, json, os, pathlib, shutil, subprocess, tempfile
P=pathlib.Path
ROOT=P(__file__).resolve().parent.parent
LOCK=ROOT/'.agents/SKILLS.lock.json'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def verify(skill,entry):
    if skill.is_symlink(): raise RuntimeError(f'Refusing symlink: {skill}')
    expected={f['path']:f['sha256'] for f in entry['files']}
    for name,sha in expected.items():
        p=skill/name
        if p.is_symlink() or any(x.is_symlink() for x in p.parents if x!=skill.parent and skill in x.parents) or not p.is_file() or digest(p)!=sha:
            raise RuntimeError(f'File missing or changed: {p}')
    return len(expected)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--check',action='store_true',help='Verify without downloading or modifying')
    ap.add_argument('--root',type=P,default=P.home()/'.agents/skills')
    a=ap.parse_args(); lock=json.loads(LOCK.read_text()); entries=lock['skills']; assert len(entries)==54
    dst=a.root.expanduser().resolve()
    if a.check:
        count=sum(verify(dst/e['name'],e) for e in entries)
        print(f'Verified {len(entries)} skill directories, {count} locked files');return
    dst.mkdir(parents=True,exist_ok=True)
    # Preflight existing local installations; never replace a mismatching or unrelated skill.
    for e in entries:
        target=dst/e['name']
        if target.exists() or target.is_symlink():verify(target,e)
    # Fetch exact commits over normal certificate validation; never execute upstream install scripts.
    cache=dst.parent/'four-dogs-upstream-notices';cache.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        for key,source in lock['sources'].items():
            checkout=P(td)/key;checkout.mkdir()
            def git(*args):
                cmd=['git','-C',str(checkout)]
                if os.environ.get('SSL_CERT_FILE') and P(os.environ['SSL_CERT_FILE']).is_file():cmd+=['-c','http.sslCAInfo='+os.environ['SSL_CERT_FILE']]
                return subprocess.check_output(cmd+list(args),text=True).strip()
            git('init','-q');git('remote','add','origin',source['repo']+'.git')
            git('fetch','--depth=1','origin',source['commit']);git('checkout','--detach','FETCH_HEAD')
            if git('rev-parse','HEAD')!=source['commit']:raise RuntimeError('Commit mismatch')
            for e in (x for x in entries if x['source']==key):
                src=checkout/'skills'/e['name'];verify(src,e)
                if not (dst/e['name']).exists():shutil.copytree(src,dst/e['name'])
            for name in ['LICENSE','CITATION.cff']:
                if (checkout/name).is_file():shutil.copyfile(checkout/name,cache/(key+'-'+name))
    count=sum(verify(dst/e['name'],e) for e in entries)
    print(f'Installed and verified {len(entries)} skill directories, {count} locked files. Restart the agent to discover skills.')
if __name__=='__main__': main()
