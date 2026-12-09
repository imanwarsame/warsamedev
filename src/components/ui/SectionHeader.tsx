import type { ReactNode } from 'react';

interface SectionHeaderProps {
	index?: string;
	label: string;
	title: ReactNode;
	intro?: ReactNode;
	id?: string;
}

/** Left-aligned section opener: small numbered label, headline, optional short intro. */
export default function SectionHeader({ index, label, title, intro, id }: SectionHeaderProps) {
	return (
		<header className='section-header'>
			<p className='eyebrow'>
				{index && <span className='eyebrow__index'>{index}</span>}
				{label}
			</p>
			<h2 className='section-title' id={id}>
				{title}
			</h2>
			{intro && <p className='section-intro'>{intro}</p>}
		</header>
	);
}
