const files = window.CATALOG_PAGES || [];
const canvas = document.querySelector('#canvas');
const flip = document.querySelector('#flipCanvas');
const book = document.querySelector('#book');
const input = document.querySelector('#page');
const count = document.querySelector('#count');
const loading = document.querySelector('#loading');
const cache = new Map();
let page = 1;
let busy = false;
let queued = null;
document.title = window.CATALOG_TITLE || 'Catalogue Hùng Pin';
count.textContent = files.length;
input.max = files.length;

function loadImage(number) {
  if (cache.has(number)) return cache.get(number);
  const promise = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = files[number - 1];
  });
  cache.set(number, promise);
  return promise;
}

async function draw(target, number) {
  const image = await loadImage(number);
  target.width = image.naturalWidth;
  target.height = image.naturalHeight;
  target.getContext('2d').drawImage(image, 0, 0);
}

function copyCurrent() {
  flip.width = canvas.width;
  flip.height = canvas.height;
  flip.getContext('2d').drawImage(canvas, 0, 0);
}

async function go(number) {
  number = Math.max(1, Math.min(files.length, number));
  if (number === page) return;
  if (busy) { queued = number; return; }
  busy = true;
  copyCurrent();
  await draw(canvas, number);
  book.className = `book ${number > page ? 'next' : 'prev'}`;
  await new Promise(resolve => setTimeout(resolve, 680));
  book.className = 'book';
  page = number;
  input.value = number;
  busy = false;
  [page - 1, page + 1].filter(n => n >= 1 && n <= files.length).forEach(loadImage);
  if (queued !== null) { const next = queued; queued = null; go(next); }
}

document.querySelector('#prev').onclick = () => go(page - 1);
document.querySelector('#next').onclick = () => go(page + 1);
input.onchange = () => go(Number(input.value));
document.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') go(page + 1);
  if (event.key === 'ArrowLeft') go(page - 1);
});
let startX = 0;
book.ontouchstart = event => startX = event.touches[0].clientX;
book.ontouchend = event => {
  const distance = event.changedTouches[0].clientX - startX;
  if (Math.abs(distance) > 45) go(page + (distance < 0 ? 1 : -1));
};
document.querySelector('#share').onclick = async () => {
  if (navigator.share) await navigator.share({ title: document.title, url: location.href });
  else { await navigator.clipboard.writeText(location.href); alert('Đã sao chép đường link'); }
};

(async () => {
  try {
    if (!files.length) throw new Error('Không có trang catalog');
    await draw(canvas, 1);
    loading.classList.add('hidden');
    if (files.length > 1) loadImage(2);
  } catch {
    loading.textContent = 'Không mở được các trang catalog.';
  }
})();
