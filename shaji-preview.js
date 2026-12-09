import {renderIssueGallery} from "./issue-gallery.js?v=1";
const gallery=document.getElementById("preview-gallery");
const status=document.getElementById("preview-state");
const {pack,issue}=gallery.dataset;
async function show(){
  if(!/^\d{3}$/.test(pack)||!/^\d{2}$/.test(issue))throw Error("invalid issue");
  const response=await fetch("./shaji-previews-"+pack+".json");
  if(!response.ok)throw Error("download failed");
  const data=await response.json();
  const images=data[issue];
  if(!Array.isArray(images)||!images.length)throw Error("missing issue");
  renderIssueGallery(gallery,document.getElementById("preview-title").textContent,images);
  status.hidden=true;
}
show().catch(()=>{status.textContent="暂时无法加载预览图，请刷新重试。";});
