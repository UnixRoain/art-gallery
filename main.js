const LIKE_API_URL = 'https://guangying-gallery.sugary-fern-6493.chatgpt.site/api/likes';
const VIEW_API_URL = 'https://guangying-gallery.sugary-fern-6493.chatgpt.site/api/views';
const IMAGE_EXTENSIONS = /\.(avif|gif|jpe?g|png|webp)$/i;
const SNAPSHOT = [{
  path: 'images/first-image.png',
  name: 'first-image.png',
  url: './images/first-image.png',
  uploadedAt: '',
}];

const gallery = document.querySelector('#gallery');
const count = document.querySelector('#photo-count');
const status = document.querySelector('#sync-status');
const likeStatus = document.querySelector('#like-status');
const emptyState = document.querySelector('#empty-state');
const refreshButton = document.querySelector('#refresh-button');
const sortButtons = [...document.querySelectorAll('[data-sort]')];
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxPosition = document.querySelector('#lightbox-position');
const lightboxCaption = document.querySelector('#lightbox-caption');
const lightboxViews = document.querySelector('#lightbox-views');
let lightboxLike = document.querySelector('#lightbox-like');
const previousButton = document.querySelector('#lightbox-prev');
const nextButton = document.querySelector('#lightbox-next');
const closeButton = document.querySelector('#lightbox-close');

let photos = [];
let selectedPath = '';
let sortMode = 'recommended';
let likesReady = false;
let viewsReady = false;
const likes = new Map();
const views = new Map();
const pendingLikes = new Set();

function displayName(filename) {
  return filename.replace(IMAGE_EXTENSIONS, '').replace(/[_-]+/g, ' ').trim();
}

function photoUrl(path) {
  return `./${path.split('/').map(encodeURIComponent).join('/')}`;
}

function imageEntries(entries) {
  if (!Array.isArray(entries)) throw new Error('图片清单格式不正确');
  const unique = new Map();
  for (const entry of entries) {
    const path = typeof entry === 'string' ? entry : entry?.path;
    if (typeof path !== 'string' || !path.startsWith('images/') || !IMAGE_EXTENSIONS.test(path)) continue;
    unique.set(path, {
      path,
      name: path.split('/').at(-1),
      url: photoUrl(path),
      uploadedAt: typeof entry === 'object' && typeof entry.uploadedAt === 'string' ? entry.uploadedAt : '',
    });
  }
  return [...unique.values()];
}

function uploadedTime(photo) {
  const value = Date.parse(photo.uploadedAt);
  return Number.isFinite(value) ? value : 0;
}

function likeCount(photo) {
  return likes.get(photo.path) ?? 0;
}

function viewCount(photo) {
  return views.get(photo.path) ?? 0;
}

function sortedPhotos() {
  return [...photos].sort((a, b) => {
    if (sortMode === 'views') {
      const difference = viewCount(b) - viewCount(a);
      if (difference) return difference;
    } else if (sortMode === 'recommended') {
      const difference = likeCount(b) - likeCount(a);
      if (difference) return difference;
    }
    return uploadedTime(b) - uploadedTime(a) || a.path.localeCompare(b.path, 'zh-CN', { numeric: true });
  });
}

function makeLikeButton(photo, extraClass = '') {
  const button = document.createElement('button');
  button.className = `like-button ${extraClass}`.trim();
  button.type = 'button';
  button.dataset.likePath = photo.path;
  button.setAttribute('aria-label', `点赞 ${displayName(photo.name)}，当前 ${likeCount(photo)} 次`);
  button.disabled = !likesReady || pendingLikes.has(photo.path);
  const heart = document.createElement('span');
  heart.setAttribute('aria-hidden', 'true');
  heart.textContent = '♡';
  const number = document.createElement('span');
  number.className = 'like-count';
  number.textContent = likesReady ? String(likeCount(photo)) : '—';
  button.append(heart, number);
  button.addEventListener('click', () => sendLike(photo.path));
  return button;
}

function makeViewCount(photo) {
  const label = document.createElement('span');
  label.className = 'view-count';
  label.textContent = `浏览 ${viewsReady ? viewCount(photo) : '—'}`;
  return label;
}

function render() {
  const order = sortedPhotos();
  count.textContent = String(photos.length).padStart(2, '0');
  gallery.replaceChildren();
  emptyState.hidden = photos.length > 0;

  order.forEach((photo, index) => {
    const card = document.createElement('article');
    card.className = 'photo-card';

    const photoButton = document.createElement('button');
    photoButton.className = 'photo-button';
    photoButton.type = 'button';
    photoButton.setAttribute('aria-label', `查看大图：${displayName(photo.name)}`);
    photoButton.addEventListener('click', () => openPhoto(photo.path));
    const frame = document.createElement('span');
    frame.className = 'photo-frame';
    const image = document.createElement('img');
    image.src = photo.url;
    image.alt = displayName(photo.name);
    image.loading = index < 3 ? 'eager' : 'lazy';
    image.decoding = 'async';
    frame.append(image);
    photoButton.append(frame);

    const details = document.createElement('div');
    details.className = 'photo-details';
    const meta = document.createElement('div');
    meta.className = 'photo-meta';
    const name = document.createElement('span');
    name.className = 'photo-name';
    name.textContent = displayName(photo.name);
    const number = document.createElement('span');
    number.className = 'photo-index';
    number.textContent = String(index + 1).padStart(2, '0');
    meta.append(name, number);
    details.append(meta, makeViewCount(photo), makeLikeButton(photo));
    card.append(photoButton, details);
    gallery.append(card);
  });
  if (lightbox.open) showSelected();
}

function showSelected() {
  const order = sortedPhotos();
  const index = order.findIndex((photo) => photo.path === selectedPath);
  if (index < 0) {
    lightbox.close();
    return;
  }
  const photo = order[index];
  lightboxImage.src = photo.url;
  lightboxImage.alt = displayName(photo.name);
  lightboxCaption.textContent = displayName(photo.name);
  lightboxViews.textContent = `浏览 ${viewsReady ? viewCount(photo) : '—'}`;
  lightboxPosition.textContent = `${String(index + 1).padStart(2, '0')} / ${String(order.length).padStart(2, '0')}`;
  previousButton.disabled = index === 0;
  nextButton.disabled = index === order.length - 1;
  const likeButton = makeLikeButton(photo, 'lightbox-like');
  lightboxLike.replaceWith(likeButton);
  lightboxLike = likeButton;
}

function openPhoto(path) {
  selectedPath = path;
  showSelected();
  lightbox.showModal();
  recordView(path);
}

function movePhoto(offset) {
  const order = sortedPhotos();
  const index = order.findIndex((photo) => photo.path === selectedPath);
  selectedPath = order[Math.min(Math.max(index + offset, 0), order.length - 1)].path;
  showSelected();
}

async function loadMetrics() {
  if (!LIKE_API_URL) {
    likesReady = false;
    viewsReady = false;
    likeStatus.textContent = '点赞服务尚未连接';
    render();
    return;
  }
  try {
    const response = await fetch(LIKE_API_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`点赞服务 ${response.status}`);
    const data = await response.json();
    if (!data || typeof data.counts !== 'object' || typeof data.views !== 'object') throw new Error('计数数据格式不正确');
    likes.clear();
    views.clear();
    for (const photo of photos) {
      const likeValue = data.counts[photo.path];
      const viewValue = data.views[photo.path];
      likes.set(photo.path, Number.isSafeInteger(likeValue) && likeValue >= 0 ? likeValue : 0);
      views.set(photo.path, Number.isSafeInteger(viewValue) && viewValue >= 0 ? viewValue : 0);
    }
    likesReady = true;
    viewsReady = true;
    likeStatus.textContent = '喜欢的作品，可以多次点赞';
  } catch (error) {
    likesReady = false;
    viewsReady = false;
    likeStatus.textContent = '计数服务暂不可用';
    console.warn('Failed to load gallery counts:', error);
  }
  render();
}

async function recordView(path) {
  try {
    const response = await fetch(VIEW_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: path }),
    });
    if (!response.ok) throw new Error(`浏览量服务 ${response.status}`);
    const data = await response.json();
    if (data.id !== path || !Number.isSafeInteger(data.count) || data.count < 0) throw new Error('浏览量结果格式不正确');
    views.set(path, Math.max(viewCount({ path }), data.count));
    viewsReady = true;
    render();
  } catch (error) {
    console.warn('Failed to record view:', error);
  }
}

async function sendLike(path) {
  if (!likesReady || pendingLikes.has(path)) return;
  pendingLikes.add(path);
  likeStatus.textContent = '正在记录点赞…';
  render();
  try {
    const response = await fetch(LIKE_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: path }),
    });
    if (!response.ok) throw new Error(`点赞服务 ${response.status}`);
    const data = await response.json();
    if (data.id !== path || !Number.isSafeInteger(data.count) || data.count < 0) throw new Error('点赞结果格式不正确');
    likes.set(path, data.count);
    likeStatus.textContent = '点赞成功，还可以继续点赞';
  } catch (error) {
    likeStatus.textContent = '点赞失败，请重试';
    console.warn('Failed to like photo:', error);
  } finally {
    pendingLikes.delete(path);
    render();
  }
}

async function refresh() {
  refreshButton.disabled = true;
  status.textContent = '正在读取最新作品…';
  try {
    const response = await fetch(`./photos.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) throw new Error(`图片清单 ${response.status}`);
    const data = await response.json();
    photos = imageEntries(data.images);
    render();
    status.textContent = `已同步 · ${photos.length} 张作品`;
  } catch (error) {
    status.textContent = '暂时无法读取图片清单，显示上次保存的作品';
    console.warn('Gallery refresh failed:', error);
  } finally {
    await loadMetrics();
    refreshButton.disabled = false;
  }
}

sortButtons.forEach((button) => button.addEventListener('click', () => {
  sortMode = button.dataset.sort;
  sortButtons.forEach((option) => {
    const active = option === button;
    option.classList.toggle('is-active', active);
    option.setAttribute('aria-pressed', String(active));
  });
  render();
}));
previousButton.addEventListener('click', () => movePhoto(-1));
nextButton.addEventListener('click', () => movePhoto(1));
closeButton.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') movePhoto(-1);
  if (event.key === 'ArrowRight') movePhoto(1);
});
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});
refreshButton.addEventListener('click', refresh);

photos = SNAPSHOT;
render();
refresh();
