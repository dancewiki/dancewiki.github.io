// This module is the only layer that joins the three sets of source records.
const base = new URL('../../', import.meta.url);
const cache = new Map();
function json(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(new URL(path, base)).then(response => {
      if (!response.ok) throw new Error('无法读取：' + path);
      return response.json();
    }));
  }
  return cache.get(path);
}

export const getGroups = () => json('data/groups.json');
export const getModels = () => json('data/models.json');
export const getIssues = id => {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('舞团编号不正确');
  return json('data/issues/' + id + '.json');
};
export const hasPreviews = issue => Boolean(issue.images?.length);
export const issueLabel = issue => issue.label || issue.title;

export function byGroup(groups, lists) {
  return groups.map((group, index) => ({...group, issues: lists[index]}))
    .sort((a, b) => b.issues.length - a.issues.length || a.order - b.order || a.id.localeCompare(b.id));
}

export async function catalog() {
  const [groups, models] = await Promise.all([getGroups(), getModels()]);
  const lists = await Promise.all(groups.map(group => getIssues(group.id)));
  return {groups: byGroup(groups, lists), models};
}

export function linkedModel(group, issue, models) {
  if (issue.model) return models.find(model => model.id === issue.model);
  if (!issue.artist) return undefined;
  const matches = models.filter(model => model.aliases.some(alias =>
    alias.group === group && normalize(alias.name) === normalize(issue.artist)));
  return matches.length === 1 ? matches[0] : undefined;
}

export function route(page, values = {}, hash = '') {
  const query = new URLSearchParams(values).toString();
  return page + '.html' + (query ? '?' + query : '') + hash;
}
export const groupURL = id => route('group', {id});
export const modelURL = id => route('model', {id});
export const issueURL = (g, id, model) => route('issue', model ? {g,id,model} : {g,id});
export const imageURL = path => new URL(path, base).href;

export function normalize(value) {
  return String(value).normalize('NFKC').toLowerCase()
    .replace(/([零〇一二两三四五六七八九十百]+)(?=[期姬]|$)/g, (part, _word, offset, whole) => {
      // Only number-like tokens: preserve names such as「小一」when there is no suffix.
      if (!/[期姬]/.test(whole[offset + part.length] || '') && !part.includes('十')) return part;
      const digits = '零一二三四五六七八九';
      const token = part.replace(/〇/g, '零').replace(/两/g, '二');
      if (!/[十百]/.test(token)) return [...token].map(x => digits.indexOf(x)).join('');
      let total = 0, value = 0;
      for (const char of token) {
        if (char === '百' || char === '十') {
          total += (value || 1) * (char === '百' ? 100 : 10);
          value = 0;
        } else {
          value = digits.indexOf(char);
        }
      }
      return String(total + value);
    }).replace(/[\s_·\-]+/g, '');
}
export function matcher(group, issue, model) {
  const alias = model?.aliases.find(entry => entry.group === group.id)?.name;
  const names = [issue.artist, model?.name, alias].filter(Boolean);
  const keywords = [issueLabel(issue), issue.title, ...(issue.keywords || []), ...names];
  for (const n of names) {
    const number = issue.title.match(/(\d+)\s*[期姬]\s*$/)?.[1];
    if (number) keywords.push(n + number + '期');
  }
  const terms = [...new Set(keywords.map(normalize))];
  const id = normalize(issue.id);
  return raw => {
    const term = normalize(raw);
    if (!term) return 0;
    if (id === term || terms.includes(term)) return 3;
    if (/^\d+$/.test(term)) {
      const number = Number(term);
      if (/^\d+$/.test(id) && Number(id) === number) return 3;
      return terms.some(t => [...t.matchAll(/\d+/g)].some(m => Number(m[0]) === number)) ? 2 : 0;
    }
    const numbered = term.match(/^(.*?)(\d+)([期姬]?)$/);
    if (numbered && numbered[1] && !/^ms/i.test(term)) {
      const [, name, number, unit] = numbered;
      const same = terms.some(t => [...t.matchAll(/(\d+)([期姬]?)/g)].some(m =>
        Number(m[1]) === Number(number) && (!unit || unit === m[2]) &&
        (t.slice(0, m.index).includes(name) || t.slice(m.index + m[0].length).includes(name))));
      return same ? 2 : 0;
    }
    return terms.some(t => t.includes(term)) ? 1 : 0;
  };
}

export function newest(a, b) {
  return (Date.parse(b.issue.publishedAt) || 0) - (Date.parse(a.issue.publishedAt) || 0)
    || (b.issue.legacyReleaseOrder || 0) - (a.issue.legacyReleaseOrder || 0)
    || a.group.order - b.group.order || a.issue.id.localeCompare(b.issue.id, 'en', {numeric:true});
}
