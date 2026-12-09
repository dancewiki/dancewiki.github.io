import {renderIssueGallery} from "./issue-gallery.js";
import {showIssuePager} from "./muse522-issue-pager.js";
'use strict';
const params=new URLSearchParams(location.search), pack=params.get('pack')??'', issue=params.get('issue')??'';
const title=document.getElementById('preview-title'), state=document.getElementById('preview-state'), gallery=document.getElementById('preview-gallery');
async function show(){
  if(!/^\d{2}$/.test(pack)||!/^p\d{3}$/.test(issue))throw Error('invalid link');
  const res=await fetch('./muse522-previews-'+pack+'.json');
  if(!res.ok)throw Error('preview unavailable');
  const data=await res.json(), entry=Object.hasOwn(data,issue)?data[issue]:null;
  if(!entry||typeof entry[0]!=='string'||!Array.isArray(entry[1])||!entry[1].length)throw Error('issue unavailable');
  title.textContent=entry[0];document.title=entry[0]+' · Muse522｜舞团 Wiki';
  renderIssueGallery(gallery,entry[0],entry[1]);state.textContent='';
}
show().then(()=>{void showIssuePager(document.getElementById('preview-pager')).catch(()=>{});}).catch(()=>{state.textContent='暂时无法加载这期的预览图。你可以返回目录重试。';});
