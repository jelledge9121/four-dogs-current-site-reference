"""Draw an ordered list of winners and alternates from reviewed, anonymous household IDs."""
import argparse
import hashlib
import json
import os
import re
import secrets
from datetime import datetime, timezone
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pool', type=Path, help='One approved anonymous household ID per line')
    parser.add_argument('winner_count', type=int)
    parser.add_argument('audit', type=Path, help='New private audit file, outside the website')
    args = parser.parse_args()
    raw = args.pool.read_bytes()
    ids = [s.strip() for s in raw.decode('utf-8-sig').splitlines() if s.strip()]
    if not all(re.fullmatch(r'H-[0-9]+', s) for s in ids):
        parser.error('Use anonymous IDs such as H-001, one per line.')
    if len(set(ids)) != len(ids) or not 0 < args.winner_count <= len(ids):
        parser.error('Check the prize count and remove duplicate IDs before drawing.')
    secrets.SystemRandom().shuffle(ids)
    result = {'time_utc':datetime.now(timezone.utc).isoformat(),'pool_sha256':hashlib.sha256(raw).hexdigest(),
              'eligible_households':len(ids),'winners_in_prize_order':ids[:args.winner_count],
              'alternates_in_order':ids[args.winner_count:]}
    with os.fdopen(os.open(args.audit, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600),'w') as f:
        json.dump(result,f,indent=2)
        f.write('\n')

if __name__=='__main__':
    main()
