import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { BrowserRouter } from 'react-router-dom';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
	<React.StrictMode>
		<BrowserRouter>
			<App />
		</BrowserRouter>
	</React.StrictMode>,
);

// Builds before January 2026 registered a caching service worker at /sw.js that could serve a
// stale home page. public/sw.js now retires it; this also removes it for visitors who land on
// any other page first.
if ('serviceWorker' in navigator) {
	navigator.serviceWorker
		.getRegistrations()
		.then((registrations) => registrations.forEach((r) => r.unregister()))
		.catch(() => {});
}
