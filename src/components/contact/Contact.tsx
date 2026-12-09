import React, { useRef, useState } from 'react';
import { TextInput, Textarea, Button } from '@mantine/core';
import {
	IconMail,
	IconBrandLinkedin,
	IconBrandGithub,
	IconSend,
	IconCheck,
	IconDownload,
} from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { Link } from 'react-router-dom';
import Reveal from '../ui/Reveal';
import SectionHeader from '../ui/SectionHeader';

const EMAIL = 'iwarsame38@gmail.com';

const channels = [
	{ label: 'Email', value: EMAIL, href: `mailto:${EMAIL}`, icon: IconMail, external: false },
	{
		label: 'LinkedIn',
		value: 'in/imanwarsame',
		href: 'https://linkedin.com/in/imanwarsame',
		icon: IconBrandLinkedin,
		external: true,
	},
	{
		label: 'GitHub',
		value: 'imanwarsame',
		href: 'https://github.com/imanwarsame',
		icon: IconBrandGithub,
		external: true,
	},
];

export default function Contact() {
	const form = useRef<HTMLFormElement>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const currentYear = new Date().getFullYear();

	const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!form.current) return;
		setIsSubmitting(true);

		try {
			// Loaded on demand so the email SDK stays out of the initial page load.
			const { sendForm } = await import('@emailjs/browser');
			await sendForm(
				import.meta.env.VITE_EMAILJS_SRVCE_ID,
				import.meta.env.VITE_EMAILJS_TPLTE_ID,
				form.current,
				import.meta.env.VITE_EMAILJS_PUB_KEY,
			);
			form.current?.reset();
			notifications.show({
				title: 'Message sent',
				message: 'Thanks for getting in touch. I’ll reply soon.',
				color: 'green',
				icon: <IconCheck size={16} />,
			});
		} catch {
			notifications.show({
				title: 'Message not sent',
				message: `Something went wrong. Please try again, or email me at ${EMAIL}.`,
				color: 'red',
			});
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<section id='contact' className='section section--contact' aria-labelledby='contact-title'>
			<div className='shell'>
				<div className='contact'>
					<div className='contact__intro'>
						<SectionHeader
							id='contact-title'
							index='03'
							label='Contact'
							title='Let’s talk about what you’re building.'
							intro='Hiring a product or engineering lead, or need a built-environment product taken from idea to launch? Tell me about it.'
						/>

						<ul className='channels'>
							{channels.map((c) => (
								<li key={c.label}>
									<a
										className='channel'
										href={c.href}
										{...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
									>
										<c.icon size={20} stroke={1.6} aria-hidden='true' />
										<span className='channel__label'>{c.label}</span>
										<span className='channel__value'>{c.value}</span>
										{c.external && <span className='visually-hidden'> (opens in a new tab)</span>}
									</a>
								</li>
							))}
							<li>
								<a className='channel' href='/CV_Iman_Warsame.pdf' download>
									<IconDownload size={20} stroke={1.6} aria-hidden='true' />
									<span className='channel__label'>CV</span>
									<span className='channel__value'>Download PDF</span>
								</a>
							</li>
						</ul>
					</div>

					<Reveal className='contact__form'>
						<form ref={form} onSubmit={sendEmail} aria-label='Send a message'>
							<div className='form-row'>
								<TextInput
									required
									type='text'
									name='user_name'
									id='user_name'
									label='Name'
									placeholder='Your name'
									autoComplete='name'
									size='md'
								/>
								<TextInput
									required
									type='email'
									name='user_email'
									id='user_email'
									label='Email'
									placeholder='you@company.com'
									autoComplete='email'
									size='md'
								/>
							</div>
							<Textarea
								required
								name='message'
								id='message'
								label='Message'
								placeholder='What are you working on?'
								minRows={5}
								autosize
								size='md'
							/>
							<Button
								type='submit'
								size='md'
								radius='xl'
								className='button-primary'
								rightSection={<IconSend size={18} aria-hidden='true' />}
								loading={isSubmitting}
							>
								Send message
							</Button>
						</form>
					</Reveal>
				</div>

				<footer className='footer'>
					<p>© {currentYear} Iman Warsame · Copenhagen</p>
					<nav aria-label='Footer'>
						<Link to='/articles'>Writing</Link>
						<Link to='/more'>More</Link>
					</nav>
				</footer>
			</div>
		</section>
	);
}
