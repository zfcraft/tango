/* 已停用的 Service Worker（自注销墓碑）
 * 离线缓存方案已移除，本文件不再缓存任何请求。
 * 仅用于清理此前访问过本站、浏览器里仍残留旧 Service Worker 和 CacheStorage 的设备：
 * 浏览器下次联网加载页面时拉到本文件 → 删除 tango-* 缓存 → 注销自身 → 此后全部走网络。
 * 等旧版本用户基本更新完后，本文件可直接删除。
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('tango-')).map(k => caches.delete(k))))
      .then(() => self.registration.unregister())
  );
});
