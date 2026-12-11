import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Hero from '../hero/Hero';
import Projects from '../projects/Projects';
import Credentials from '../credentials/Credentials';
import OffTheClock from '../offTheClock/OffTheClock';
import Contact from '../contact/Contact';

/**
 * The main story: Hero, Selected Work, Credentials, Off the clock, Contact.
 * Remaining projects live on /more.
 */
export default function Home() {
	const { hash } = useLocation();

	// Arriving from another page with a section hash (e.g. /#contact): jump to it.
	useEffect(() => {
		if (!hash) return;
		const el = document.getElementById(hash.slice(1));
		if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
	}, [hash]);

	return (
		<main className='home'>
			<Hero />
			<Projects />
			<Credentials />
			<OffTheClock />
			<Contact />
		</main>
	);
}
