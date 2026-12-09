const dlg=document.querySelector('dialog'), full=dlg.querySelector('img'), tiles=[...document.querySelectorAll('.tile')], counter=dlg.querySelector('output'), prev=dlg.querySelector('#prev-photo'), next=dlg.querySelector('#next-photo'); let i=0,trigger;
function show(n){if(n<0||n>=tiles.length)return;i=n;const thumb=tiles[i].querySelector('img');full.src=thumb.src;full.alt=thumb.alt;counter.textContent=(i+1)+' / '+tiles.length;prev.disabled=i===0;next.disabled=i===tiles.length-1}
tiles.forEach((tile,n)=>tile.addEventListener('click',()=>{trigger=tile;show(n);dlg.showModal();dlg.querySelector('#close-photo').focus()}));prev.onclick=()=>show(i-1);next.onclick=()=>show(i+1);dlg.querySelector('#close-photo').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{full.removeAttribute('src');trigger?.focus()});dlg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(i+(e.key==='ArrowLeft'?-1:1))}});

if(/^wangfei-jingwu-0[1-4]\.html$/.test(location.pathname.split('/').pop())&&new URLSearchParams(location.search).get('from')==='jingwu'){
  import('./jingwu-issue-pager.js').then(async({showIssuePager})=>{
    if(await showIssuePager(document.querySelector('.pager'))){
      const back=document.querySelector('.top a:last-child');
      if(back){back.href='./group-jingwu.html';back.textContent='返回精舞社';}
    }
  }).catch(()=>{});
}
