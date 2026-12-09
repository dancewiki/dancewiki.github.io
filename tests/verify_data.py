"""Run from the repository root: python3 tests/verify_data.py."""
import json
import re
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def load(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))

def identities(rows, kind):
    ids = [row['id'] for row in rows]
    assert all(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*', i) for i in ids), (kind, ids)
    assert len(ids) == len(set(ids)), (kind, Counter(ids))
    return set(ids)

def image(row, prefix):
    path = Path(row['src'])
    assert not path.is_absolute() and '..' not in path.parts, path
    assert path.is_relative_to(prefix), path
    assert row['width'] > 0 and row['height'] > 0, row
    with (ROOT / path).open('rb') as file:
        head = file.read(12)
    if path.suffix == '.webp':
        assert head[:4] == b'RIFF' and head[8:12] == b'WEBP', path
    return path

groups, models = load('data/groups.json'), load('data/models.json')
group_ids, model_ids = identities(groups, 'group'), identities(models, 'model')
assert all(re.fullmatch('[a-z0-9-]+', item) for item in group_ids)
assert {f'{g}.json' for g in group_ids} == {p.name for p in (ROOT / 'data/issues').glob('*.json')}
all_issues, all_images, release_count = {}, [], 0
for group in groups:
    g = group['id']
    assert group['name'] and isinstance(group['order'], int)
    rows = load(f'data/issues/{g}.json')
    identities(rows, g)
    for row in rows:
        assert row['title'].strip(), (g, row)
        all_issues[(g,row['id'])] = row
        if row.get('model'):
            assert row['model'] in model_ids, row
            m = next(m for m in models if m['id'] == row['model'])
            assert any(alias['group']==g for alias in m['aliases']), row
        if row.get('publishedAt'):
            stamp = datetime.fromisoformat(row['publishedAt'])
            assert stamp.tzinfo is not None, row['publishedAt']
        if row.get('images'):
            release_count += 1
        for item in row.get('images', []):
            all_images.append(image(item, Path('images',g)))
for model in models:
    alias_groups = {alias['group'] for alias in model['aliases']}
    assert alias_groups <= group_ids
    assert set(model.get('tagOrder',[])) <= alias_groups
    assert all(a['name'].strip() for a in model['aliases'])
    prefix = Path('images/models')
    if model.get('portrait'):
        image(model['portrait'],prefix)
    for featured in model.get('featured', []):
        image(featured['image'],prefix)
        if featured.get('issue'):
            ref = featured['issue']
            assert ref['group'] in alias_groups
            row = all_issues[(ref['group'], ref['issue'])]
            assert row.get('images'), ref
print(f'{len(groups)} groups, {len(all_issues)} catalog records, {release_count} published galleries, '
      f'{len(all_images)} gallery images, {len(models)} model profiles: OK')
