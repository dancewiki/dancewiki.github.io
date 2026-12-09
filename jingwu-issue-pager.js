const catalogPath='./group-jingwu.html?v=nav2';
const validLink=/^\.\/(?:jingwu-preview\.html\?pack=\d{2}&issue=p\d{3}|wangfei-jingwu-0[1-4]\.html\?from=jingwu)$/;

export async function showIssuePager(nav,currentUrl=location.href){
  if(!nav)return false;
  const response=await fetch(catalogPath);
  if(!response.ok)return false;
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  const entries=[...page.querySelectorAll('.issues a[href]')].flatMap(a=>{
    const href=a.getAttribute('href');
    return validLink.test(href)?[{href,title:a.textContent.trim()}]:[];
  });
  const key=value=>{
    const u=new URL(value,currentUrl);
    return u.pathname.endsWith('/jingwu-preview.html')
      ? [u.pathname,u.searchParams.get('pack'),u.searchParams.get('issue')].join('|')
      : u.pathname;
  };
  const index=entries.findIndex(entry=>key(entry.href)===key(currentUrl));
  if(index<0)return false;
  const card=(entry,rel,label)=>{
    if(!entry){
      const spacer=document.createElement('span');
      spacer.setAttribute('aria-hidden','true');
      return spacer;
    }
    const link=document.createElement('a'), labelEl=document.createElement('small'), title=document.createElement('strong');
    link.href=entry.href;
    link.rel=rel;
    labelEl.textContent=label;
    title.textContent=entry.title;
    link.append(labelEl,title);
    return link;
  };
  nav.replaceChildren(card(entries[index-1],'prev','← 上一期'),card(entries[index+1],'next','下一期 →'));
  nav.hidden=false;
  return true;
}
