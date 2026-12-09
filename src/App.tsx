import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { ModalsProvider } from '@mantine/modals';
import GlassNavbar from './components/navbar/GlassNavbar';
import { lightTheme, darkTheme } from '../theme';
import { useDevStore } from './store';
import { Routes, Route, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { usePerformanceMonitor } from './hooks/usePerformanceMonitor';
import { useArticles } from './hooks/useArticles';

// Lazy load components to reduce initial bundle size
const Home = lazy(() => import('./components/home/Home'));
const Articles = lazy(() => import('./components/articles/Articles'));
const MDPage = lazy(() => import('./components/articles/MDPage'));
const Photography = lazy(() => import('./components/photography/Photography'));
const More = lazy(() => import('./components/more/More'));

import './styles.css';

export default function App() {
	const { darkMode } = useDevStore();
	const theme = darkMode ? darkTheme : lightTheme;
	const { articles } = useArticles();
	const { pathname, hash } = useLocation();

	// New page, no section hash: start at the top.
	useEffect(() => {
		if (!hash) window.scrollTo(0, 0);
	}, [pathname, hash]);

	// Monitor performance in development
	if (process.env.NODE_ENV === 'development') {
		usePerformanceMonitor();
	}

	return (
		<MantineProvider theme={theme} forceColorScheme={darkMode ? 'dark' : 'light'}>
			<ModalsProvider>
				<Notifications />
				<GlassNavbar />

				<Suspense fallback={<div style={{ minHeight: '100svh' }} />}>
					<Routes>
						<Route path='/' element={<Home />} />
						<Route path='/articles' element={<Articles />} />
						<Route path='/photography' element={<Photography />} />
						<Route path='/more' element={<More />} />
						{articles.map((article) => (
							<Route
								key={article.id}
								path={article.url}
								element={<MDPage fileName={article.mdFile} />}
							/>
						))}
					</Routes>
				</Suspense>
			</ModalsProvider>
		</MantineProvider>
	);
}
