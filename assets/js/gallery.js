import {imageURL} from './data.js';

export function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value != null) element.textContent = value;
  return element;
}
export function link(label, href, className) {
  const a = node('a', className, label);
  a.href = href;
  return a;
}
export function button(label, className) {
  const control = node('button', className, label);
  control.type = 'button';
  return control;
}

export function photo(item, fallback, eager = false) {
  const frame = node('span', 'photo loading');
  const img = node('img');
  img.alt = item.alt || fallback;
  img.width = item.width;
  img.height = item.height;
  img.loading = eager ? 'eager' : 'lazy';
  img.decoding = 'async';
  if (item.width && item.height) frame.style.setProperty('--ratio', item.width + '/' + item.height);
  img.addEventListener('load', () => frame.classList.remove('loading'), {once:true});
  img.addEventListener('error', () => {
    frame.classList.remove('loading');
    frame.classList.add('broken');
    frame.append(node('span', 'photo-error', '图片暂时无法显示'));
  }, {once:true});
  img.src = imageURL(item.src);
  frame.append(img);
  return frame;
}

export function issueGallery(title, images) {
  const gallery = node('section', images.length === 1 ? 'issue-photos single' : 'issue-photos');
  gallery.setAttribute('aria-label', '预览图');
  const grid = node('div', 'photo-grid');
  const dialog = node('dialog', 'lightbox');
  dialog.setAttribute('aria-label', '预览大图');
  const bar = node('div', 'lightbox-bar');
  const prev = button('上一张', 'button');
  const next = button('下一张', 'button');
  const counter = node('output');
  counter.tabIndex = -1;
  counter.setAttribute('aria-live', 'polite');
  bar.append(prev, counter, next);
  const stage = node('div', 'lightbox-stage');
  const full = node('img');
  stage.append(full);
  dialog.append(bar, stage);
  gallery.append(grid, dialog);
  let current = 0, trigger, startedOnBackground = false;
  const alt = i => images[i].alt || (title + ' · 预览图 ' + (i + 1));
  function show(index) {
    if (index < 0 || index >= images.length) return;
    current = index;
    full.alt = alt(index);
    full.src = imageURL(images[index].src);
    counter.textContent = (index + 1) + ' / ' + images.length;
    prev.disabled = index === 0;
    next.disabled = index === images.length - 1;
    if (document.activeElement === prev && prev.disabled || document.activeElement === next && next.disabled) {
      counter.focus();
    }
  }
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);

  function onBackground(event) {
    if (event.target === dialog || event.target === stage) return true;
    if (event.target !== full) return false;
    if (!full.naturalWidth || !full.naturalHeight) return true;
    const box = full.getBoundingClientRect();
    const scale = Math.min(box.width / full.naturalWidth, box.height / full.naturalHeight);
    const padX = (box.width - full.naturalWidth * scale) / 2;
    const padY = (box.height - full.naturalHeight * scale) / 2;
    return event.clientX < box.left + padX || event.clientX > box.right - padX
      || event.clientY < box.top + padY || event.clientY > box.bottom - padY;
  }
  dialog.addEventListener('pointerdown', event => {
    startedOnBackground = event.isPrimary && event.button === 0 && onBackground(event);
  });
  dialog.addEventListener('pointercancel', () => { startedOnBackground = false; });
  dialog.addEventListener('click', event => {
    if (startedOnBackground && onBackground(event)) dialog.close();
    startedOnBackground = false;
  });
  dialog.addEventListener('close', () => {
    full.removeAttribute('src');
    document.body.classList.remove('modal-open');
    trigger?.focus();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  grid.append(...images.map((entry, index) => {
    const tile = button(null, 'preview-tile');
    const num = node('span', 'preview-number', String(index + 1).padStart(2, '0'));
    num.setAttribute('aria-hidden', 'true');
    tile.setAttribute('aria-label', '查看第 ' + (index + 1) + ' 张');
    tile.append(photo(entry, alt(index), index < 4));
    if (images.length > 1) tile.append(num);
    tile.onclick = () => {
      trigger = tile;
      show(index);
      dialog.showModal();
      document.body.classList.add('modal-open');
      counter.focus();
    };
    return tile;
  }));
  return gallery;
}

export function carousel(items, name, issueLink) {
  const section = node('section', 'zone carousel');
  section.id = 'gallery';
  const head = node('div', 'section-head');
  const heading = node('h2', null, '预览图');
  const controls = node('div', 'carousel-controls');
  const prev = button('‹', 'button');
  const next = button('›', 'button');
  prev.setAttribute('aria-label', '上一张精选图');
  next.setAttribute('aria-label', '下一张精选图');
  const count = node('output');
  count.setAttribute('aria-live', 'polite');
  controls.append(prev, count, next);
  head.append(heading, controls);
  const stage = node('div', 'carousel-stage');
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-label', name + '预览图，左右方向键浏览');
  stage.tabIndex = 0;
  section.append(head, stage);
  let current = 0, finger;
  const frames = new Map();
  function show(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    if (!frames.has(current)) {
      const figure = node('figure'), caption = node('figcaption');
      if (item.issue) caption.append(link(item.caption, issueLink(item.issue)));
      else caption.textContent = item.caption;
      figure.append(photo(item.image, item.caption, true), caption);
      frames.set(current, figure);
    }
    stage.replaceChildren(frames.get(current));
    count.textContent = (current + 1) + ' / ' + items.length;
  }
  prev.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  stage.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  stage.addEventListener('touchstart', event => {
    const touch = event.changedTouches[0];
    finger = [touch.clientX, touch.clientY];
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { finger = null; });
  stage.addEventListener('touchend', event => {
    if (!finger) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - finger[0], y = touch.clientY - finger[1];
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) show(current + (x < 0 ? 1 : -1));
    finger = null;
  }, {passive:true});
  show(0);
  return section;
}
