const moliCatalogLink=document.querySelector('.top a[href^="./wangfei.html#moli-"]');
if(moliCatalogLink){
  moliCatalogLink.href='./group-moli.html';
  moliCatalogLink.textContent='返回魔丽舞社';
}
const issueGroupLabel=document.querySelector('.kicker > span');
if(issueGroupLabel){
  issueGroupLabel.textContent=issueGroupLabel.textContent.split('·',1)[0].trim();
  issueGroupLabel.classList.add('issue-group-label');
}
const dlg=document.querySelector('dialog'), full=dlg.querySelector('img'), tiles=[...document.querySelectorAll('.tile')], counter=dlg.querySelector('output'), prev=dlg.querySelector('#prev-photo'), next=dlg.querySelector('#next-photo'); let i=0,trigger;
function show(n){if(n<0||n>=tiles.length)return;i=n;const thumb=tiles[i].querySelector('img');full.src=thumb.src;full.alt=thumb.alt;counter.textContent=(i+1)+' / '+tiles.length;prev.disabled=i===0;next.disabled=i===tiles.length-1}
tiles.forEach((tile,n)=>tile.addEventListener('click',()=>{trigger=tile;show(n);dlg.showModal();dlg.querySelector('#close-photo').focus()}));prev.onclick=()=>show(i-1);next.onclick=()=>show(i+1);dlg.querySelector('#close-photo').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{full.removeAttribute('src');trigger?.focus()});dlg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(i+(e.key==='ArrowLeft'?-1:1))}});
