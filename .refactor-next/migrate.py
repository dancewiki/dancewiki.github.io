"""One-time conversion of the legacy public Git tree. Run only in a fresh legacy checkout."""
import base64, hashlib, json, re, shutil
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from html_legacy import read

def parse(path):
    return read(path)
def content(node):
    return ' '.join(node.text_content().split())
def save(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
def pictures(group, ident, images):
    result = []
    for i, (w,h,payload,*alt) in enumerate(images, 1):
        data = base64.b64decode(payload, validate=True)
        assert data[:4]==b'RIFF' and data[8:12]==b'WEBP', (group,ident,i)
        p=Path('images',group,ident,f'{i:03}.webp')
        p.parent.mkdir(parents=True,exist_ok=True)
        assert not p.exists(), p
        p.write_bytes(data)
        assert p.read_bytes()==data
        row=dict(src=p.as_posix(),width=int(w),height=int(h))
        if alt and alt[0]: row['alt']=alt[0]
        result.append(row)
    return result

home=parse('index.html')
script=next(home.walk('script')).text_content()
def array(name):
    return json.loads(re.search(rf'^const {name}=(\[.*\]);$',script,re.M)[1])
def obj(name, prefix=''):
    return json.loads(re.search(rf'^const {name}={re.escape(prefix)}({{.*}})',script,re.M)[1])
counts=obj('groupIssueCounts','Object.freeze(')
old_paths=obj('groupPages')
search={r[1].removeprefix('./').replace('?from=jingwu',''):r for r in array('issuePreviews')}
recent=[x.get('href').removeprefix('./') for x in next(home.walk(id='recent-list')).walk('a')]
groups=[]
source={}
targets={}
remaining_packs={}
for group in ['jingwu','muse522','queen','shaji']:
    for p in sorted(Path().glob(group+'-previews-*.json')):
        pack=p.stem.rsplit('-',1)[1]
        for key,value in json.loads(p.read_text()).items():
            remaining_packs[group,pack,key]=value
for serial,(gid,old_path) in enumerate(old_paths.items(),1):
    assert gid==f'g{serial}'
    gp=Path(old_path)
    g=gp.stem[6:]
    group_doc=parse(gp)
    items=list(next(next(group_doc.walk('main')).walk('section')).walk('li'))
    name=content(next(group_doc.walk('h1')))
    assert len(items)==counts[gid], (g,len(items),counts[gid])
    desc=[node.get('content') for node in group_doc.walk('meta',name='description')]
    groups.append(dict(id=g,name=name,description=desc[0] if desc else '',order=serial))
    rows=[]
    for pos,item in enumerate(items,1):
        label=content(item)
        link=[node.get('href') for node in item.walk('a')]
        key=link[0].removeprefix('./') if link else ''
        if key.startswith('wangfei-'): key=urlsplit(key).path
        title=label
        imgs=[]
        ident=f'entry-{pos:03}'
        if g in ('queen','shaji') and key:
            page=parse(key)
            gallery=next(page.walk(id='preview-gallery'))
            ident=gallery.get('data-issue')
            if g=='shaji': ident=str(int(ident))
            imgs=remaining_packs.pop((g,gallery.get('data-pack'),gallery.get('data-issue')))
            title=content(next(page.walk('h1')))
        elif key.startswith('wangfei-'):
            page=parse(key)
            title=content(next(page.walk('h1')))
            ident=('qiansui-' if g=='moli' else 'jiamei-')+str(int(Path(key).stem.rsplit('-',1)[1]))
            for image in [node for node in next(page.walk('main')).walk('img') if node.get('src')]:
                prefix,payload=image.get('src').split(',',1)
                assert prefix=='data:image/webp;base64'
                imgs.append([image.get('width'),image.get('height'),payload,image.get('alt')])
        elif key:
            q={k:v[0] for k,v in parse_qs(urlsplit(key).query).items()}
            ident=q['issue']
            title,imgs=remaining_packs.pop((g,q['pack'],ident))
        assert label and (not key or imgs), (g,key)
        row=dict(id=ident,title=title)
        if label!=title: row['label']=label
        if key:
            assert key in search, key
            terms=list(dict.fromkeys(a for a in (search[key][0],search[key][3]) if a and a not in (label,title)))
            if terms: row['keywords']=terms
            row['images']=pictures(g,ident,imgs)
            targets[key]={'group':g,'issue':ident}
            source[key]=row
            batch={'shaji':5,'queen':4,'muse522':3,'jingwu':2,'moli':1}.get(g,0)
            row['legacyReleaseOrder']=batch*1000+pos
            if key in recent: row['legacyReleaseOrder']=6000+len(recent)-recent.index(key)
        rows.append(row)
    assert len({r['id'] for r in rows})==len(rows)
    save(f'data/issues/{g}.json',rows)
assert not remaining_packs and set(source)==set(search), (len(remaining_packs),set(search)-set(source))
save('data/groups.json',groups)
names={g['name']:g['id'] for g in groups}
profile=parse('wangfei.html')
for p in Path().glob('*.webp'):
    target=Path('images/models/wangfei',p.name)
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.move(p,target)
def model_img(image):
    desc={k:image.get(k) for k in ('alt','width','height')}
    desc.update(width=int(desc['width']),height=int(desc['height']),src='images/models/wangfei/'+Path(image.get('src')).name)
    assert Path(desc['src']).is_file()
    return desc
model=dict(id='wangfei',name=content(next(profile.walk('h1'))),portrait=model_img(next(next(profile.walk('aside')).walk('img'))),aliases=[],featured=[])
for tr in [row for row in next(profile.walk(id='aliases')).walk('tr') if row.find('td') is not None]:
    g, alias, status=[content(td) for td in [c for c in tr.children if not isinstance(c,str) and c.tag in ('th','td')]]
    row=dict(group=names[g],name=alias)
    if not re.match(r'^\d+ 期$',status): row['emptyLabel']=status
    model['aliases'].append(row)
for f in [f for f in profile.walk('figure') if f.find('figcaption') is not None]:
    c=f.find('figcaption')
    row=dict(image=model_img(f.find('img')),caption=content(c))
    refs=[node.get('href') for node in c.walk('a')]
    if refs: row['issue']=targets[refs[0].removeprefix('./')]
    model['featured'].append(row)
model['tagOrder']=[Path(a.get('href')).stem[6:] for a in [a for a in next(profile.walk('footer')).walk('a') if content(a).startswith('#')]]
release_links=[a for li in next(profile.walk(id='releases')).walk('li') for a in li.walk('a')]
model['issues']=[targets[a.get('href').removeprefix('./')] for a in release_links]
for a,t in zip(release_links,model['issues'],strict=True):
    row=next(x for x in source.values() if x['id']==t['issue'] and x['images'][0]['src'].split('/')[1]==t['group'])
    assert int(re.search(r'(\d+) 张预览图',content(a))[1])==len(row['images'])
assert len(model['featured'])==11 and len(model['aliases'])==6 and len(model['issues'])==22
for t in model.pop('issues'):
    p=Path(f"data/issues/{t['group']}.json")
    rows=json.loads(p.read_text())
    next(row for row in rows if row['id']==t['issue'])['model']=model['id']
    save(p, rows)
save('data/models.json',[model])
print(len(groups),sum(counts.values()),len(source),sum(len(row['images']) for row in source.values()),len(list(Path('images').rglob('*.webp'))))
for pattern in ('group-*.html','shaji-*.html','queen-*.html','wangfei-*.html','jingwu-preview.html','muse522-preview.html','*.js','*.css','*-previews-*.json'):
    for p in Path().glob(pattern): p.unlink()
