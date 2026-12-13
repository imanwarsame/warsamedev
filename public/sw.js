/*
 * Retires the service worker that builds before January 2026 installed at /sw.js.
 *
 * That worker served a cached copy of "/" whose scripts no longer exist, so returning
 * visitors saw a blank home page. Browsers check this file for updates on each visit;
 * finding it changed, they install this version, which clears every cache, unregisters
 * itself and reloads open pages from the network.
 *
 * Keep this file for as long as old visitors may come back: removing it lets /sw.js fall
 * through to index.html again, which browsers refuse as a worker, so the old one would stay.
 */

self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(keys.map((key) => caches.delete(key)));
			await self.registration.unregister();
			const windows = await self.clients.matchAll({ type: 'window' });
			await Promise.all(windows.map((client) => client.navigate(client.url).catch(() => {})));
		})(),
	);
});

// No fetch handler: every request goes straight to the network.
