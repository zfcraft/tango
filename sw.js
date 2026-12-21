/* 单词帖 Service Worker
 * 策略：
 *  - 页面 / JS / manifest：网络优先，成功即回写缓存；断网回退缓存
 *  - 音频：首次请求整段下载进缓存，之后按 Range 切片回放（离线也能点句朗读）
 *  - 图标等图片：缓存优先
 * 修改预缓存清单（SHELL）时把 VERSION 加 1。
 */
const VERSION = 'v1';
const SHELL_CACHE = 'tango-shell-' + VERSION;
const MEDIA_CACHE = 'tango-media-v1';

const SHELL = [
  './',
  './index.html',
  './mobile.html',
  './vocab.js',
  './content.js',
  './manifest.webmanifest',
  './manifest-mobile.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL_CACHE)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(k => {
        if (k.startsWith('tango-shell-') && k !== SHELL_CACHE) return caches.delete(k);
        return undefined; // 媒体缓存跨版本保留，升级后不用重新下载音频
      })))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/audio/')) {
    e.respondWith(audioFirst(req));
    return;
  }
  if (req.mode === 'navigate' || /\.(?:html|js|webmanifest)$/.test(url.pathname)) {
    e.respondWith(networkFirst(req));
    return;
  }
  if (url.pathname.includes('/icons/') || /\.(?:png|jpe?g|webp|svg|ico)$/i.test(url.pathname)) {
    e.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const net = await fetch(req);
    if (net && net.ok && net.type === 'basic') cache.put(req, net.clone());
    return net;
  } catch (err) {
    let hit = await cache.match(req, { ignoreSearch: true });
    if (!hit && req.mode === 'navigate') {
      hit = await cache.match(new URL('./index.html', self.registration.scope).href);
    }
    if (hit) return hit;
    return new Response('当前处于离线状态，且本页尚未缓存。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(MEDIA_CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try {
    const net = await fetch(req);
    if (net && net.ok) cache.put(req, net.clone());
    return net;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

function parseRange(header, size) {
  const m = /bytes=(\d*)-(\d*)/.exec(header || '');
  if (!m) return null;
  let start, end;
  if (m[1] === '') {
    const n = Number(m[2]);
    if (!isFinite(n) || n <= 0) return null;
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!isFinite(start) || !isFinite(end) || start > end || start >= size) return null;
  return { start, end };
}

async function audioFirst(req) {
  const url = new URL(req.url);
  const key = url.origin + url.pathname;
  const cache = await caches.open(MEDIA_CACHE);
  let full = await cache.match(key);
  if (!full) {
    try {
      const net = await fetch(key); // 不带 Range 拉整段，便于缓存
      if (!net || !net.ok) return net || new Response('', { status: 504, statusText: 'Offline' });
      await cache.put(key, net.clone());
      full = net;
    } catch (err) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  }
  const range = req.headers.get('range');
  if (!range) return full;
  try {
    const buf = await full.arrayBuffer();
    const r = parseRange(range, buf.byteLength);
    if (!r) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + buf.byteLength } });
    }
    const chunk = buf.slice(r.start, r.end + 1);
    return new Response(chunk, {
      status: 206,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Range': 'bytes ' + r.start + '-' + r.end + '/' + buf.byteLength,
        'Content-Length': String(chunk.byteLength),
        'Accept-Ranges': 'bytes'
      }
    });
  } catch (err) {
    return full;
  }
}
