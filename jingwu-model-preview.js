import {showIssuePager} from './jingwu-issue-pager.js';
if(new URLSearchParams(location.search).get('from')==='jingwu'){
  void showIssuePager(document.getElementById('preview-pager')).catch(()=>{});
}
