import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IconMenu2, IconX } from '@tabler/icons-react';
import LogoLight from '../../assets/logo_light_mode.png';
import LogoDark from '../../assets/logo_dark_mode.png';
import { useDevStore } from '../../store';
import DarkModeToggle from '../darkmode/DarkModeToggle';
import { scrollToSection } from '../../lib/scroll';

type NavItem =
	| { label: string; kind: 'section'; id: string }
	| { label: string; kind: 'route'; to: string };

const items: NavItem[] = [
	{ label: 'Work', kind: 'section', id: 'work' },
	{ label: 'Credentials', kind: 'section', id: 'credentials' },
	{ label: 'Off the clock', kind: 'section', id: 'off-the-clock' },
	{ label: 'Writing', kind: 'route', to: '/articles' },
	{ label: 'More', kind: 'route', to: '/more' },
];

const SECTION_IDS = ['work', 'credentials', 'off-the-clock', 'contact'];

/** Which home-page section is in the middle of the viewport. */
function useActiveSection(enabled: boolean): string | null {
	const [active, setActive] = useState<string | null>(null);

	useEffect(() => {
		if (!enabled || typeof IntersectionObserver === 'undefined') {
			setActive(null);
			return;
		}
		const visible = new Map<string, boolean>();
		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((e) => visible.set(e.target.id, e.isIntersecting));
				setActive(SECTION_IDS.find((id) => visible.get(id)) ?? null);
			},
			// A thin band across the middle of the screen decides the active section.
			{ rootMargin: '-45% 0px -50% 0px' },
		);
		// The home page is lazy-loaded, so its sections may not exist yet: keep looking for a while.
		const observed = new Set<string>();
		let raf = 0;
		let tries = 0;
		const attach = () => {
			SECTION_IDS.forEach((id) => {
				const el = document.getElementById(id);
				if (el && !observed.has(id)) {
					observer.observe(el);
					observed.add(id);
				}
			});
			if (observed.size < SECTION_IDS.length && tries++ < 300) raf = requestAnimationFrame(attach);
		};
		attach();
		return () => {
			cancelAnimationFrame(raf);
			observer.disconnect();
		};
	}, [enabled]);

	return active;
}

export default function GlassNavbar() {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const { darkMode } = useDevStore();
	const [open, setOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);
	const navRef = useRef<HTMLElement>(null);
	const onHome = pathname === '/';
	const activeSection = useActiveSection(onHome);

	// Close the mobile menu on route change, Escape or a tap outside.
	useEffect(() => setOpen(false), [pathname]);
	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
		const onDown = (e: PointerEvent) => {
			if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('keydown', onKey);
		document.addEventListener('pointerdown', onDown);
		return () => {
			document.removeEventListener('keydown', onKey);
			document.removeEventListener('pointerdown', onDown);
		};
	}, [open]);

	// Firm up the glass once content starts passing beneath it.
	useEffect(() => {
		const onScroll = () => setScrolled(window.scrollY > 24);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	const goToSection = (e: MouseEvent, id: string) => {
		e.preventDefault();
		setOpen(false);
		if (onHome && scrollToSection(id)) return;
		navigate(`/#${id}`);
	};

	const isActive = (item: NavItem) =>
		item.kind === 'section'
			? onHome && activeSection === item.id
			: pathname === item.to || pathname.startsWith(`${item.to}/`);

	const renderLink = (item: NavItem, className: string) => {
		const active = isActive(item);
		const common = {
			className: `${className} ${active ? 'is-active' : ''}`,
			'aria-current': active ? ('page' as const) : undefined,
		};
		return item.kind === 'section' ? (
			<a
				key={item.label}
				href={`/#${item.id}`}
				onClick={(e) => goToSection(e, item.id)}
				{...common}
			>
				{item.label}
			</a>
		) : (
			<Link key={item.label} to={item.to} {...common}>
				{item.label}
			</Link>
		);
	};

	const contactActive = onHome && activeSection === 'contact';

	return (
		<header
			ref={navRef}
			className={`nav ${scrolled ? 'nav--scrolled' : ''} ${open ? 'nav--open' : ''}`}
		>
			<nav className='nav__surface' aria-label='Main'>
				<div className='nav__bar'>
					<Link
						to='/'
						className='nav__brand'
						aria-label='Iman Warsame, home'
						onClick={(e) => {
							if (onHome) {
								e.preventDefault();
								window.scrollTo({ top: 0, behavior: 'smooth' });
								window.history.replaceState(window.history.state, '', '/');
							}
						}}
					>
						<img src={darkMode ? LogoDark : LogoLight} width={32} height={32} alt='' />
						<span className='nav__name'>Iman Warsame</span>
					</Link>

					<div className='nav__links'>{items.map((item) => renderLink(item, 'nav__link'))}</div>

					<div className='nav__end'>
						<DarkModeToggle />
						<a
							href='/#contact'
							className={`nav__cta ${contactActive ? 'is-active' : ''}`}
							aria-current={contactActive ? 'page' : undefined}
							onClick={(e) => goToSection(e, 'contact')}
						>
							Get in touch
						</a>
						<button
							className='nav__toggle'
							aria-expanded={open}
							aria-controls='nav-menu'
							aria-label={open ? 'Close menu' : 'Open menu'}
							onClick={() => setOpen((o) => !o)}
						>
							{open ? <IconX size={22} /> : <IconMenu2 size={22} />}
						</button>
					</div>
				</div>

				<div className='nav__menu' id='nav-menu' hidden={!open}>
					{items.map((item) => renderLink(item, 'nav__menu-link'))}
				</div>
			</nav>
		</header>
	);
}
