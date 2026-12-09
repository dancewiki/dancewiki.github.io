export function renderIssueGallery(gallery,title,entries){
  if(!entries.length)throw Error('no preview');
  const images=entries.map(([width,height,payload],i)=>{
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>680||height>680||typeof payload!=='string'||!(/^[A-Za-z0-9+/]+=*$/.test(payload)))throw Error('invalid image');
    const img=document.createElement('img');
    img.width=width;img.height=height;img.alt=title+' · 预览图 '+(i+1);
    img.loading=i<4?'eager':'lazy';img.decoding='async';img.src='data:image/webp;base64,'+payload;
    return img;
  });
  gallery.setAttribute('aria-label','预览图');
  if(images.length===1){
    const figure=document.createElement('figure');
    figure.append(images[0]);gallery.replaceChildren(figure);
    return;
  }
  gallery.classList.add('preview-grid');
  const dialog=document.createElement('dialog'), full=document.createElement('img'), bar=document.createElement('div'), counter=document.createElement('output');
  dialog.className='preview-lightbox';dialog.setAttribute('aria-label','预览大图');
  bar.className='preview-bar';counter.setAttribute('aria-live','polite');
  const button=label=>{const el=document.createElement('button');el.type='button';el.textContent=label;return el;};
  const prev=button('上一张'),next=button('下一张'),close=button('关闭');
  bar.append(prev,counter,next,close);dialog.append(bar,full);gallery.after(dialog);
  let current=0,trigger;
  const show=index=>{
    if(index<0||index>=images.length)return;
    current=index;full.src=images[current].src;full.alt=images[current].alt;
    counter.textContent=(current+1)+' / '+images.length;
    prev.disabled=current===0;next.disabled=current===images.length-1;
    if((prev.disabled&&document.activeElement===prev)||(next.disabled&&document.activeElement===next))close.focus();
  };
  prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);
  close.onclick=()=>dialog.close();
  // The img element fills the row, but object-fit leaves dark space around some photos.
  const onBackground=event=>{
    if(event.target===dialog)return true;
    if(event.target!==full||!full.naturalWidth||!full.naturalHeight)return false;
    const box=full.getBoundingClientRect();
    const scale=Math.min(box.width/full.naturalWidth,box.height/full.naturalHeight);
    const padX=(box.width-full.naturalWidth*scale)/2;
    const padY=(box.height-full.naturalHeight*scale)/2;
    return event.clientX<box.left+padX||event.clientX>box.right-padX
      ||event.clientY<box.top+padY||event.clientY>box.bottom-padY;
  };
  let startedOnBackground=false;
  dialog.addEventListener('pointerdown',event=>{
    startedOnBackground=event.isPrimary&&event.button===0&&onBackground(event);
  });
  dialog.addEventListener('pointercancel',()=>{startedOnBackground=false;});
  dialog.addEventListener('click',event=>{
    if(startedOnBackground&&onBackground(event))dialog.close();
    startedOnBackground=false;
  });
  dialog.addEventListener('close',()=>{full.removeAttribute('src');trigger?.focus();});
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();show(current+(event.key==='ArrowLeft'?-1:1));
  });
  gallery.replaceChildren(...images.map((img,index)=>{
    const tile=button(''),frame=document.createElement('span'),number=document.createElement('span');
    tile.className='preview-tile';tile.setAttribute('aria-label','查看第 '+(index+1)+' 张');
    frame.className='preview-frame';number.className='preview-number';
    number.setAttribute('aria-hidden','true');number.textContent=String(index+1).padStart(2,'0');
    frame.append(img);tile.append(frame,number);
    tile.onclick=()=>{trigger=tile;show(index);dialog.showModal();close.focus();};
    return tile;
  }));
}
