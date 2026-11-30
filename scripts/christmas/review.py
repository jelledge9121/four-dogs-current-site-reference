"""Filter the private Netlify CSV before manual household review. Writes only anonymous row references."""
import argparse
import csv
import json
import re
from datetime import datetime
from pathlib import Path

def key(value):
    return re.sub(r'[^a-z0-9]', '', value.casefold())

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export',type=Path)
    parser.add_argument('review',type=Path)
    parser.add_argument('--edition',type=int,default=2026)
    args=parser.parse_args()
    config=json.loads((Path(__file__).resolve().parents[2]/f'src/data/christmas/{args.edition}.json').read_text())
    start,end=[datetime.fromisoformat(config[k]) for k in ('opens','closesExclusive')]
    with args.export.open(encoding='utf-8-sig',newline='') as source:
        data=csv.DictReader(source)
        headers={key(h):h for h in data.fieldnames or []}
        stamp=next((headers[k] for k in ('createdat','submissiondate','submittedat','date') if k in headers),None)
        if not stamp or not {'name','email','city','completed','eligible','preview'}<=headers.keys():
            parser.error('Unrecognized export columns. Use the campaign entry CSV with its recorded timestamp.')
        seen={}
        findings=[]
        for i,record in enumerate(data,1):
            row={key(k):(v or '').strip() for k,v in record.items()}
            reason='review household'
            try:
                when=datetime.fromisoformat(record[stamp].strip().replace('Z','+00:00'))
                if when.utcoffset() is None: raise ValueError
                if not start<=when<end:reason='exclude outside entry window'
            except ValueError:
                reason='hold for verified timezone-aware Netlify timestamp'
            if row['preview'].lower()=='yes':reason='exclude preview'
            elif row['eligible']!='yes' or row['completed']!='yes' or not all(row[k] for k in ('name','email','city')):reason='exclude incomplete'
            email=row['email'].casefold()
            identity=' '.join((row['name']+' '+row['city']).casefold().split())
            matches=[]
            if reason=='review household':
                for fingerprint in [('email',email),('name-city',identity)]:
                    if fingerprint in seen:matches.append(seen[fingerprint])
                    else:seen[fingerprint]=i
            findings.append((i,reason,','.join(map(str,sorted(set(matches))))))
    with args.review.open('x',newline='') as out:
        writer=csv.writer(out);writer.writerow(['Export row (first data row = 1)','Review status','Possible match rows']);writer.writerows(findings)

if __name__=='__main__':
    main()
