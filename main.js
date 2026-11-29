const SOURCE = {
  owner: 'UnixRoain',
  repository: 'art-gallery',
  branch: 'main',
  folder: 'images',
};

const IMAGE_EXTENSIONS = /\.(avif|gif|jpe?g|png|webp)$/i;
const SNAPSHOT = [{
  path: 'images/first-image.png',
  name: 'first-image.png',
  url: './images/first-image.png',
}];

const gallery = document.querySelector('#gallery');
const count = document.querySelector('#photo-count');
const status = document.querySelector('#sync-status');
const emptyState = document.querySelector('#empty-state');
const refreshButton = document.querySelector('#refresh-button');
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxPosition = document.querySelector('#lightbox-position');
const lightboxCaption = document.querySelector('#lightbox-caption');
const previousButton = document.querySelector('#lightbox-prev');
const nextButton = document.querySelector('#lightbox-next');
const closeButton = document.querySelector('#lightbox-close');

let photos = [];
let selectedIndex = 0;

function displayName(filename) {
  return filename.replace(IMAGE_EXTENSIONS, '').replace(/[_-]+/g, ' ').trim();
}

function photoUrl(path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  return `https://raw.githubusercontent.com/${SOURCE.owner}/${SOURCE.repository}/${SOURCE.branch}/${encodedPath}`;
}

function imageEntries(tree) {
  if (!Array.isArray(tree)) return [];
  const folderPrefix = `${SOURCE.folder}/`;
  return tree
    .filter((item) => item.type === 'blob' && item.path.startsWith(folderPrefix) && IMAGE_EXTENSIONS.test(item.path))
    .map((item) => ({ path: item.path, name: item.path.split('/').at(-1), url: photoUrl(item.path) }))
    .sort((a, b) => a.path.localeCompare(b.path, 'zh-CN', { numeric: true }));
}

function render() {
  count.textContent = String(photos.length).padStart(2, '0');
  gallery.replaceChildren();
  emptyState.hidden = photos.length > 0;

  photos.forEach((photo, index) => {
    const card = document.createElement('article');
    card.className = 'photo-card';
    const button = document.createElement('button');
    button.className = 'photo-button';
    button.type = 'button';
    button.setAttribute('aria-label', `查看大图：${displayName(photo.name)}`);
    button.addEventListener('click', () => openPhoto(index));

    const frame = document.createElement('span');
    frame.className = 'photo-frame';
    const image = document.createElement('img');
    image.src = photo.url;
    image.alt = displayName(photo.name);
    image.loading = index < 3 ? 'eager' : 'lazy';
    image.decoding = 'async';
    frame.append(image);

    const meta = document.createElement('span');
    meta.className = 'photo-meta';
    const name = document.createElement('span');
    name.className = 'photo-name';
    name.textContent = displayName(photo.name);
    const number = document.createElement('span');
    number.className = 'photo-index';
    number.textContent = String(index + 1).padStart(2, '0');
    meta.append(name, number);
    button.append(frame, meta);
    card.append(button);
    gallery.append(card);
  });
}

function showSelected() {
  const photo = photos[selectedIndex];
  if (!photo) return;
  lightboxImage.src = photo.url;
  lightboxImage.alt = displayName(photo.name);
  lightboxCaption.textContent = displayName(photo.name);
  lightboxPosition.textContent = `${String(selectedIndex + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
  previousButton.disabled = selectedIndex === 0;
  nextButton.disabled = selectedIndex === photos.length - 1;
}

function openPhoto(index) {
  selectedIndex = index;
  showSelected();
  lightbox.showModal();
}

function movePhoto(offset) {
  selectedIndex = Math.min(Math.max(selectedIndex + offset, 0), photos.length - 1);
  showSelected();
}

async function refresh() {
  refreshButton.disabled = true;
  status.textContent = '正在读取最新作品…';
  try {
    const url = `https://api.github.com/repos/${SOURCE.owner}/${SOURCE.repository}/git/trees/${encodeURIComponent(SOURCE.branch)}?recursive=1`;
    const response = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status}`);
    const data = await response.json();
    if (data.truncated) throw new Error('GitHub 返回的文件列表不完整');
    photos = imageEntries(data.tree);
    render();
    status.textContent = `已同步 · ${photos.length} 张作品`;
  } catch (error) {
    status.textContent = '暂时无法连接 GitHub，显示上次保存的作品';
    console.warn('Gallery refresh failed:', error);
  } finally {
    refreshButton.disabled = false;
  }
}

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

