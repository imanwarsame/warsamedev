import ArticleList from './ArticleList';
import SiteFooter from '../ui/SiteFooter';

export default function Articles() {
	return (
		<main className='page'>
			<div className='shell shell--narrow'>
				<header className='page__header'>
					<p className='eyebrow'>Writing</p>
					<h1 className='page__title'>Notes on product and engineering.</h1>
					<p className='section-intro'>
						Incentives, validation and building software in the built environment.
					</p>
				</header>
				<ArticleList />
				<SiteFooter />
			</div>
		</main>
	);
}
