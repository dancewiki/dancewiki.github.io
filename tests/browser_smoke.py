"""Run while serving the repository with python3 -m http.server 8000."""
import json
import os
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.environ.get('WIKI_TEST_URL', 'http://127.0.0.1:8000/')
GROUPS = json.loads((ROOT/'data/groups.json').read_text())
errors = []

with sync_playwright() as playwright:
    executable = os.environ.get('WIKI_CHROMIUM')
    browser = playwright.chromium.launch(**({'executable_path': executable} if executable else {}))
    desktop = browser.new_page(viewport={'width':1200,'height':900})
    desktop.on('pageerror', lambda error: errors.append(str(error)))
    desktop.on('console', lambda event: errors.append(event.text) if event.type=='error' else None)
    desktop.on('response', lambda response: errors.append(f'{response.status}: {response.url}') if response.status>=400 else None)
    desktop.on('requestfailed', lambda request: errors.append(f'{request.failure}: {request.url}') if request.failure!='net::ERR_ABORTED' else None)

    def open_path(path, ready, page=desktop):
        page.goto(BASE+path)
        expect(page.locator(ready)).to_be_visible()
        expect(page.locator('#error')).to_be_hidden()

    def loaded(page, selector):
        image = page.locator(selector).first
        image.scroll_into_view_if_needed()
        expect(image).to_be_visible()
        image.evaluate("(img) => img.decode()")
        assert image.evaluate('(img) => img.naturalWidth > 0'), image.get_attribute('src')

    open_path('', '#groups')
    expect(desktop.locator('#group-list a')).to_have_count(16)
    expect(desktop.locator('#recent-list li')).to_have_count(10)
    assert desktop.locator('#recent-list').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==5
    assert '57姬' in desktop.locator('#recent-list li').first.inner_text()
    expected = {'小唯':'小唯', '千穗':'千穗', '王妃':'嘉美', '千穗三期':'千穗 3 期'}
    for term, title in expected.items():
        desktop.locator('#search').fill(term)
        expect(desktop.locator('#result-list').get_by_text(title, exact=False).first).to_be_visible()
        expect(desktop.locator('#groups')).to_be_hidden()
        assert all('/issue.html?' in a for a in desktop.locator('#result-list a').evaluate_all('(as) => as.map(a => a.href)'))
    desktop.locator('#clear-search').click()
    expect(desktop.locator('#groups')).to_be_visible()

    for group in GROUPS:
        g = group['id']
        rows = json.loads((ROOT/f'data/issues/{g}.json').read_text())
        open_path(f'group.html?id={quote(g)}', '#view')
        expect(desktop.locator('h1')).to_have_text(group['name'])
        expect(desktop.locator('.group-issues li')).to_have_count(len(rows))

    for group,keyword in [('jimeishe','艾拉'),('pink','安琪'),('huayang','百合'),('shaji','56')]:
        open_path(f'group.html?id={group}', '#view')
        before = desktop.locator('.group-issues li').count()
        desktop.locator('#group-filter').fill(keyword)
        results = desktop.locator('.group-issues li').all_text_contents()
        assert 0 < len(results) < before and all(keyword in row for row in results), results
        desktop.get_by_role('button',name='清除筛选').click()
        expect(desktop.locator('.group-issues li')).to_have_count(before)

    open_path('group.html?id=moli', '#view')
    expect(desktop.locator('.group-issues').get_by_role('link',name='模特专页：王妃').first).to_have_attribute('href','model.html?id=wangfei')
    samples = [('shaji','56'),('queen','001'),('jingwu','p124'),('jingwu','jiamei-1'),
               ('moli','qiansui-3'),('muse522','p125')]
    for group,ident in samples:
        rows = json.loads((ROOT/f'data/issues/{group}.json').read_text())
        row = next(row for row in rows if row['id']==ident)
        open_path(f'issue.html?g={group}&id={ident}', '#view')
        expect(desktop.locator('h1')).to_have_text(row['title'])
        expect(desktop.locator('.preview-tile')).to_have_count(len(row['images']))
        loaded(desktop,'.preview-tile img')
        if row.get('model'):
            expect(desktop.get_by_role('link',name='模特专页：王妃')).to_have_attribute('href','model.html?id=wangfei')
        if len(row['images']) > 1:
            thumbnail = desktop.locator('.preview-tile').first
            thumbnail.click()
            dialog = desktop.locator('.lightbox')
            expect(dialog).to_be_visible()
            assert dialog.get_by_role('button').all_text_contents() == ['上一张','下一张']
            dialog.get_by_role('button',name='下一张').click()
            expect(dialog.locator('output')).to_have_text('2 / '+str(len(row['images'])))
            offset = dialog.locator('output').evaluate('e=>{const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)}')
            assert offset < 1, offset
            loaded(desktop,'.lightbox img')
            dialog.locator('img').click()
            expect(dialog).to_be_visible()
            dialog.press('Escape')
            expect(dialog).to_be_hidden()
            thumbnail.click()
            desktop.mouse.click(1,1)
            expect(dialog).to_be_hidden()
            if group=='shaji':
                thumbnail.click()
                loaded(desktop,'.lightbox img')
                box = dialog.locator('img').bounding_box()
                desktop.mouse.click(box['x']+2,box['y']+box['height']/2)
                expect(dialog).to_be_hidden()
        if group=='shaji':
            expect(desktop.locator('a[rel=next]')).to_have_attribute('href','issue.html?g=shaji&id=57')

    open_path('wangfei.html#releases', '#view')
    assert '/model.html?id=wangfei#releases' in desktop.url, desktop.url
    expect(desktop.locator('h1')).to_have_text('王妃')
    expect(desktop.locator('.aliases-table tbody tr')).to_have_count(6)
    expect(desktop.locator('#releases li')).to_have_count(22)
    expect(desktop.locator('.footer-tags a')).to_have_count(6)
    expect(desktop.locator('.carousel figcaption')).to_contain_text('美人御')
    loaded(desktop,'.carousel img')
    for _ in range(3):
        desktop.get_by_role('button',name='下一张精选图').click()
    expect(desktop.locator('.carousel output')).to_have_text('4 / 11')
    loaded(desktop,'.carousel img')
    assert desktop.locator('.carousel-stage').evaluate('''stage=>{
        const frame=stage.querySelector('figure').getBoundingClientRect();
        const image=stage.querySelector('img').getBoundingClientRect();
        return Math.abs(frame.left+frame.width/2-image.left-image.width/2)<1;
    }''')
    for _ in range(3):
        desktop.get_by_role('button',name='上一张精选图').click()
    desktop.get_by_role('button',name='上一张精选图').click()
    expect(desktop.locator('.carousel output')).to_have_text('11 / 11')
    desktop.get_by_role('button',name='下一张精选图').click()
    expect(desktop.locator('.carousel output')).to_have_text('1 / 11')
    desktop.get_by_role('button',name='下一张精选图').click()
    desktop.locator('.carousel figcaption a').click()
    expect(desktop.locator('h1')).to_have_text('千穗 3 期')
    assert 'model=wangfei' in desktop.url

    mobile = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    open_path('', '#recent-list', mobile)
    expect(mobile.locator('#recent-list li')).to_have_count(10)
    assert mobile.locator('#recent-list').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==5
    open_path('issue.html?g=shaji&id=56', '#view', mobile)
    mobile.locator('.preview-tile').first.tap()
    expect(mobile.locator('.lightbox')).to_be_visible()
    mobile.locator('.lightbox').get_by_role('button',name='下一张').tap()
    expect(mobile.locator('.lightbox output')).to_contain_text('2 /')
    assert desktop.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert not errors, errors
    print(f'Chromium: 首页、16 个舞团、{len(samples)} 个图集、王妃档案、搜索筛选、灯箱和移动端全部通过')
    browser.close()
