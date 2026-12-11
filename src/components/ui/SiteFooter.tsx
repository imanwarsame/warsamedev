import { Link } from 'react-router-dom';

/** Footer shared by every page. */
export default function SiteFooter() {
	const year = new Date().getFullYear();
	return (
		<footer className='footer'>
			<p>© {year} Iman Warsame · Copenhagen</p>
			<nav aria-label='Footer'>
				<Link to='/'>Home</Link>
				<Link to='/articles'>Writing</Link>
				<Link to='/photography'>Photography</Link>
				<Link to='/more'>More</Link>
			</nav>
		</footer>
	);
}
