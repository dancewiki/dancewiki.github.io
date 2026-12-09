import {showIssuePager} from './jingwu-issue-pager.js';
if(new URLSearchParams(location.search).get('from')==='jingwu'){
  const back=document.querySelector('.top a:last-child');
  if(back){back.href='./group-jingwu.html';back.textContent='返回精舞社';}
  void showIssuePager(document.getElementById('preview-pager')).catch(()=>{});
}
