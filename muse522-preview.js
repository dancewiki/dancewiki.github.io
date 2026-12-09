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
  const cards=entry[1].map(([width,height,payload],i)=>{
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>680||height>680||!(/^[A-Za-z0-9+/]+=*$/.test(payload)))throw Error('invalid image');
    const figure=document.createElement('figure'),image=document.createElement('img');image.width=width;image.height=height;image.alt=entry[0]+' · 预览图 '+(i+1);image.loading=i===0?'eager':'lazy';image.decoding='async';image.src='data:image/webp;base64,'+payload;figure.append(image);return figure;
  });
  gallery.replaceChildren(...cards);state.textContent='';
}
show().then(()=>{void showIssuePager(document.getElementById('preview-pager')).catch(()=>{});}).catch(()=>{state.textContent='暂时无法加载这期的预览图。你可以返回目录重试。';});
