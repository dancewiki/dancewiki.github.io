import {
  catalog, getGroups, getModels, getIssues, hasPreviews, issueLabel, linkedModel,
  groupURL, modelURL, issueURL, matcher, newest
} from './data.js';
import {node, link, button, photo, issueGallery, carousel} from './gallery.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const view = $('view');
const homeAnchor = './#catalog';

function title(name) {
  document.title = name + '｜舞团 Wiki';
  return node('h1', null, name);
}
function list(className = 'cards') { return node('ul', className); }
function card(label, href, detail) {
  const li = node('li', 'card');
  const inner = href ? link(null, href, 'card-main') : node('span', 'card-main');
  inner.append(node('strong', null, label));
  if (detail) inner.append(node('small', 'muted', detail));
  li.append(inner);
  return li;
}
function badge(model) {
  const a = link('模特专页 · ' + model.name, modelURL(model.id), 'tag');
  a.setAttribute('aria-label', '模特专页：' + model.name);
  return a;
}
function pager(items, active, noun, getName, getURL) {
  const nav = node('nav', 'pager');
  nav.setAttribute('aria-label', '相邻' + noun);
  if (active < 0) return nav;
  for (const [offset, side, label] of [[-1,'prev','← 上一'],[1,'next','下一']]) {
    const item = items[active+offset];
    if (!item) continue;
    const a = link(null, getURL(item));
    a.rel = side;
    a.append(node('small', null, label + (noun === '期' ? '期' : '个舞团') + (offset > 0 ? ' →' : '')));
    a.append(node('strong', null, getName(item)));
    nav.append(a);
  }
  return nav;
}
function filter(id, placeholder) {
  const form = node('form', 'filter');
  form.role = 'search';
  form.addEventListener('submit', event => event.preventDefault());
  const label = node('label', 'sr-only', placeholder);
  label.htmlFor = id;
  const input = node('input');
  Object.assign(input, {type:'search',id,placeholder,autocomplete:'off'});
  const clear = button('×');
  clear.setAttribute('aria-label', '清除筛选');
  clear.hidden = true;
  input.addEventListener('input', () => { clear.hidden = !input.value; });
  clear.onclick = () => {
    input.value = '';
    input.dispatchEvent(new Event('input'));
    input.focus();
  };
  form.append(label, input, clear);
  return [form,input];
}
function sectionHead(label, count) {
  const head = node('div', 'section-head');
  head.append(node('h2', null, label), count);
  return head;
}

async function showHome() {
  $('catalog-link').textContent = '目录';
  const {groups, models} = await catalog();
  const index = [];
  for (const group of groups) {
    $('group-list').append(card(group.name, groupURL(group.id), '已有 ' + group.issues.length + ' 期'));
    for (const issue of group.issues.filter(hasPreviews)) {
      const model = linkedModel(group.id, issue, models);
      index.push({group,issue,test:matcher(group,issue,model)});
    }
  }
  $('group-total').textContent = groups.length + ' 个舞团';
  $('model-total').textContent = models.length + ' 位模特';
  for (const model of models) {
    const aliases = [...new Set(model.aliases.map(a => a.name))].filter(x => x !== model.name);
    $('model-list').append(card(model.name, modelURL(model.id), aliases.join(' / ')));
  }
  const toCard = ({group,issue}) => card(issueLabel(issue), issueURL(group.id,issue.id), group.name);
  $('recent-list').append(...index.slice().sort(newest).slice(0,10).map(toCard));
  for (const id of ['recent','groups','models','search-section']) $(id).hidden = false;
  const input = $('search');
  let limit = 24, found = [];
  function paint() {
    $('result-list').replaceChildren(...found.slice(0,limit).map(toCard));
    $('more').hidden = found.length <= limit;
  }
  function search() {
    const term = input.value.trim();
    limit = 24;
    found = term ? index.map(item => [item,item.test(term)]).filter(pair => pair[1] > 0)
      .sort((a,b) => b[1]-a[1]).map(pair => pair[0]) : [];
    $('results').hidden = !term;
    $('result-empty').hidden = found.length !== 0;
    $('result-count').textContent = found.length + ' 期';
    $('clear-search').hidden = !input.value;
    for (const id of ['recent','groups','models']) $(id).hidden = Boolean(term);
    paint();
  }
  $('home-search').addEventListener('submit', event => event.preventDefault());
  input.addEventListener('input', search);
  $('more').onclick = () => {
    const firstNew = limit;
    limit += 24;
    paint();
    $('result-list').children[firstNew]?.querySelector('a')?.focus();
  };
  $('clear-search').onclick = () => { input.value = ''; search(); input.focus(); };
  search();
}

async function showGroup() {
  const {groups, models} = await catalog();
  const i = groups.findIndex(group => group.id === params.get('id'));
  if (i < 0) throw new Error('找不到这个舞团。');
  const group = groups[i], rows = group.issues;
  const section = node('section', 'zone');
  const listing = list('cards group-issues');
  const count = node('span', 'muted');
  count.setAttribute('role','status');
  const empty = node('p','muted');
  const [form,input] = filter('group-filter','按艺名或期号筛选');
  form.hidden = !rows.length;
  section.append(sectionHead('期数',count),form,listing,empty);
  const prepared = rows.map(issue => {
    const model = linkedModel(group.id,issue,models);
    const item = card(issueLabel(issue), hasPreviews(issue) ? issueURL(group.id,issue.id) : null);
    if (model) item.append(badge(model));
    return {item,test:matcher(group,issue,model)};
  });
  function paint() {
    const term = input.value.trim();
    const found = prepared.filter(entry => !term || entry.test(term));
    listing.replaceChildren(...found.map(entry => entry.item));
    count.textContent = term ? found.length + ' / ' + rows.length + ' 期' : rows.length + ' 期';
    empty.hidden = found.length !== 0;
    empty.textContent = term ? '没有匹配的期数。' : group.emptyLabel || '暂无收录期数。';
  }
  input.addEventListener('input',paint);
  const groupNav = pager(groups,i,'舞团',g=>g.name,g=>groupURL(g.id));
  view.append(title(group.name));
  if (group.description) view.append(node('p','lede',group.description));
  if (groupNav.childElementCount) view.append(groupNav);
  view.append(section);
  paint();
}

async function modelIssues(groups, model, models) {
  const scoped = [...new Set(model.aliases.map(alias => alias.group))]
    .map(id => groups.find(group => group.id === id)).filter(Boolean);
  const lists = await Promise.all(scoped.map(group => group.issues || getIssues(group.id)));
  return scoped.flatMap((group,i) => lists[i]
    .filter(issue => hasPreviews(issue) && linkedModel(group.id, issue, models)?.id === model.id)
    .map(issue => ({group,issue})));
}

async function showIssue() {
  const [groups,models] = await Promise.all([getGroups(),getModels()]);
  const group = groups.find(g=>g.id===params.get('g'));
  if (!group) throw new Error('找不到这个舞团。');
  const rows = await getIssues(group.id);
  const issue = rows.find(row => row.id === params.get('id'));
  if (!issue) throw new Error('找不到这个分期。');
  const model = linkedModel(group.id,issue,models);
  const viaModel = Boolean(model && params.get('model') === model.id);
  const catalogLink = $('catalog-link');
  catalogLink.href = groupURL(group.id);
  catalogLink.textContent = '返回' + group.name;
  catalogLink.before(link('目录', homeAnchor));
  const meta = node('p','eyebrow',group.name + (issue.label && group.id === 'queen' ? ' · ' + issue.id : ''));
  view.append(meta,title(issue.title));
  if (model) {
    const wrap = node('div','issue-meta');
    wrap.append(badge(model));
    view.append(wrap);
  }
  if (hasPreviews(issue)) view.append(issueGallery(issue.title,issue.images));
  else view.append(node('p','muted','这期暂无公开预览图。'));
  const ordered = viaModel
    ? await modelIssues(groups,model,models)
    : rows.filter(row => !hasPreviews(issue) || hasPreviews(row)).map(row => ({group,issue:row}));
  const i = ordered.findIndex(entry => entry.group.id === group.id && entry.issue.id === issue.id);
  const navigation = pager(ordered,i,'期',r=>r.issue.title,
    r=>issueURL(r.group.id,r.issue.id,viaModel ? model.id : undefined));
  if (navigation.childElementCount) view.append(navigation);
}

async function showModel() {
  const [groups,models] = await Promise.all([getGroups(),getModels()]);
  const model = models.find(item=>item.id===params.get('id'));
  if (!model) throw new Error('找不到这个模特档案。');
  const entries = await modelIssues(groups,model,models);
  const byID = new Map(groups.map(group=>[group.id,group]));
  const releaseGroups = model.aliases.map(a=>a.group).filter((g,i,a)=>a.indexOf(g)===i)
    .map(g=>({group:byID.get(g), entries:entries.filter(e=>e.group.id===g)})).filter(g=>g.entries.length);
  const content = node('div','profile-content'), aside = node('aside','profile-aside');
  view.classList.add('profile');
  if (model.portrait) {
    const avatar = photo(model.portrait, model.name + '档案头像', true);
    avatar.classList.add('portrait');
    aside.append(avatar);
  }
  const shortcuts = node('nav','shortcuts');
  shortcuts.setAttribute('aria-label','本页索引');
  if (model.featured?.length) shortcuts.append(link('预览图','#gallery'));
  shortcuts.append(link('舞团与艺名','#aliases'),link('已有预览图','#releases'));
  for (const {group} of releaseGroups) shortcuts.append(link(group.name,'#'+group.id));
  aside.append(shortcuts);
  content.append(title(model.name),node('p','lede',entries.length + ' 期有预览 · ' + releaseGroups.length + ' 个舞团有分期预览'));
  if (model.featured?.length) content.append(carousel(model.featured,model.name,r=>issueURL(r.group,r.issue,model.id)));
  const aliases = node('section','zone');
  aliases.id = 'aliases';
  const table = node('table','aliases-table');
  const thead = node('thead'), header = node('tr'), tbody = node('tbody');
  for (const text of ['舞团','艺名','预览图收录']) {
    const cell = node('th',null,text); cell.scope = 'col'; header.append(cell);
  }
  thead.append(header);
  for (const alias of model.aliases) {
    const row = node('tr');
    const n = entries.filter(entry=>entry.group.id===alias.group).length;
    row.append(node('td',null,byID.get(alias.group).name),node('td',null,alias.name),
      node('td','muted',n ? n + ' 期' : alias.emptyLabel || '暂无分期页'));
    tbody.append(row);
  }
  table.append(thead,tbody);
  aliases.append(node('h2',null,'舞团与艺名'),table);
  const releases = node('section','zone');
  releases.id = 'releases';
  releases.append(node('h2',null,'已有预览图'));
  if (!releaseGroups.length) releases.append(node('p','muted','暂无分期预览图。'));
  for (const {group,entries} of releaseGroups) {
    const block = node('section','release-group'), head = node('div','section-head'), listing = list();
    block.id = group.id;
    const name = model.aliases.find(a=>a.group===group.id)?.name;
    head.append(node('h3',null,group.name),node('span','muted',name + ' · ' + entries.length + ' 期'));
    listing.append(...entries.map(({issue})=>card(issueLabel(issue),issueURL(group.id,issue.id,model.id),
      issue.images.length + ' 张预览图')));
    block.append(head,listing);
    releases.append(block);
  }
  const tags = node('nav','footer-tags');
  tags.setAttribute('aria-label','关联舞团');
  for (const id of model.tagOrder || [...new Set(model.aliases.map(a=>a.group))]) {
    if (byID.has(id)) tags.append(link('#' + byID.get(id).name,groupURL(id),'tag'));
  }
  $('footer').prepend(tags);
  content.append(aliases,releases);
  view.append(aside,content);
}

const tasks = {index:showHome,group:showGroup,issue:showIssue,model:showModel};
async function start() {
  try {
    await tasks[document.body.dataset.page]();
    if (view) view.hidden = false;
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (error) {
    $('error').replaceChildren(document.createTextNode(error.message + ' '),link('返回目录', homeAnchor));
    $('error').hidden = false;
  } finally {
    $('loading').hidden = true;
  }
}
start();
