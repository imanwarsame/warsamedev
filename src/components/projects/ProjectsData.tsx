import GPI from '../../assets/Projects/GPI.webp';
import Garviz from '../../assets/Projects/Garviz.webp';
import EnergyPlanner from '../../assets/Projects/EnergyPlanner.webp';
import HS2 from '../../assets/Projects/HS2.webp';
import Genoa from '../../assets/Projects/Genoa.webp';
import EnergyPlannerVideo from '../../assets/Projects/EnergyPlanner.mp4';
import HumanMaintenanceManual from '../../assets/Projects/HMM.webp';
import TrackTheTube from '../../assets/Projects/TrackTheTube.webp';
import TrackTheShip from '../../assets/Projects/TrackTheShip.webp';
import TrackTheShipVideo from '../../assets/Projects/TrackTheShip.mp4';
import type { Project } from './Projects';

/**
 * Projects data.
 *
 * `featured: true` puts a project in Selected Work on the home page, in array order.
 * Keep that to between three and five. Everything else appears on the /more page.
 *
 * Featured projects should have an `outcome`, a `role` and one `metric`.
 * Confidential projects set `visual` to draw an abstract illustration instead of a screenshot.
 *
 * Media:
 * - `imageUrl`: still preview.
 * - `loopVideo`: optional short muted clip (mp4, a few seconds) that plays in place of the still.
 *   To add the deck configurator clip: put it in src/assets/Projects, import it at the top
 *   (e.g. `import GPIClip from '../../assets/Projects/GPI.mp4';`) and set `loopVideo: GPIClip`.
 * - `liveEmbed`: optional URL that can be loaded in place, inline, on larger screens.
 * - `videoUrl`: longer video (local mp4, YouTube or a Tella share link) shown in the details dialog.
 */

export const projects: Project[] = [
	{
		title: 'Track the Tube',
		featured: true,
		category: 'Live data map · Side project',
		imageUrl: TrackTheTube,
		webLink: 'https://trackthetube.warsame.dev/',
		githubLink: 'https://github.com/imanwarsame/trackthetube',
		liveEmbed: 'https://trackthetube.warsame.dev/',
		outcome:
			'A live map of every London Underground train, built from TfL’s open data.',
		role: 'Solo: product, data model and engineering',
		metric: { value: '11 lines', label: 'every Tube train, animated in real time' },
		description:
			'Turns TfL arrival predictions into train positions by matching each train to its route, then animating it between stations at the display frame rate. Includes live departure boards, line status and a follow-a-train mode.',
		technologies: ['React', 'TypeScript', 'deck.gl', 'MapLibre', 'TfL API', 'Vite'],
		videoUrl: null,
	},
	{
		title: 'GPI Designer',
		featured: true,
		category: '3D configurator · Client product',
		imageUrl: GPI,
		webLink: 'https://designer.groundplug.dk/',
		githubLink: null,
		outcome:
			'Customers design their deck in 3D and see the quantities, cost and time saved with GroundPlug screw foundations.',
		role: 'Delivery lead and full-stack developer',
		metric: { value: 'Live', label: 'with Ground Plug’s customers, helping drive sales' },
		description:
			'A customer-facing Three.js web app that helps Ground Plug International sell its screw foundation system. Customers design their deck in 3D and see the quantities, the cost and the time saved by using GroundPlug screws for the foundation. When a customer sends in a design, the tool produces the drawings and bill of quantities the sales team needs to quote. I led delivery and owned client communication and requirements. I also built across the React front end and ASP.NET Core back end.',
		technologies: ['React', 'TypeScript', 'Three.js', 'ASP.NET Core', 'C#', 'MUI', 'Vite'],
		videoUrl: null,
	},
	{
		title: 'AirPave',
		featured: true,
		category: 'Airport Pavement Management System',
		imageUrl: null,
		visual: 'runway',
		confidential: true,
		webLink: 'https://www.ramboll.com/airpave',
		linkLabel: 'Product page',
		githubLink: null,
		outcome:
			'Pavement inspections logged on site from a phone, then turned into maintenance plans for airport owners.',
		role: 'Lead developer: software architecture and product development',
		metric: { value: 'In operation', label: 'at airports across Europe and Asia' },
		description:
			'An asset management system for airport pavements, in use at airports across Europe and Asia. Inspectors record defects on site from mobile devices; the platform plans maintenance and generates recommendations for airport owners. As lead developer I owned the software architecture and product development. It has been validated in live operational environments. Its components are shared with the other products in the asset management portfolio I lead technically. Client details are confidential.',
		technologies: [
			'React',
			'TypeScript',
			'ASP.NET Core',
			'C#',
			'Mantine',
			'SQL Server',
			'Azure',
			'Entity Framework',
			'Entra ID',
			'Mapbox',
		],
		videoUrl: null,
	},
	{
		title: 'HS2',
		featured: true,
		category: 'High-speed rail · Infrastructure',
		imageUrl: HS2,
		webLink: 'https://www.bbc.com/news/articles/ce784xdg47do',
		linkLabel: 'BBC News feature',
		githubLink: null,
		outcome:
			'Carried out Category III design checks and ran the commercial and project management on sub-lot SL8.',
		role: 'Structural engineer and commercial & project manager',
		metric: { value: '£3m+', label: 'of engineering work across ~40 assets' },
		description:
			'HS2 is the UK’s high-speed rail programme (£72bn to £98bn). As structural engineer and commercial & project manager on sub-lot SL8, I managed over £3m of engineering work across around 40 assets, with teams from several companies. I carried out Category III design checks, including the Carol Green rail underbridge (see video). I also prototyped a web platform that brought scattered project data into a single source of truth.',
		technologies: ['React', 'JavaScript', 'ASP.NET', 'C#', 'MongoDB', 'Azure'],
		videoUrl:
			'https://www.youtube.com/watch?v=Sl84gfVv5FA&list=PLQHXGU97P0FJ4cdR_sB669tRAv0f5em8_&index=1',
	},
	{
		title: 'Port of Genoa Breakwater',
		featured: true,
		category: 'Maritime · Parametric design',
		imageUrl: Genoa,
		webLink:
			'https://www.webuildgroup.com/en/projects/dams-hydroelectric-plants/genoa-s-new-breakwater/',
		linkLabel: 'Project page',
		githubLink: null,
		outcome: 'Helped build the parametric design system for the breakwater’s concrete caissons.',
		role: 'Parametric design engineer',
		metric: { value: '€937m', label: 'Europe’s deepest breakwater' },
		description:
			'Genoa’s new breakwater will be the deepest in Europe and one of the deepest in the world, giving ultra-large ships direct access to the terminals and a wide turning basin. I contributed to the parametric design system for its concrete caissons.',
		technologies: ['Sofistik', 'Parametric design'],
		videoUrl: 'https://www.youtube.com/watch?v=CZL7jlurelY',
	},

	// More: shown on /more
	{
		title: 'Track the Ship',
		category: 'Live data map · Side project',
		imageUrl: TrackTheShip,
		webLink: 'https://tracktheship.warsame.dev/',
		githubLink: 'https://github.com/imanwarsame/tracktheship',
		description:
			'A live map of every ship around Copenhagen and the Øresund, built from open AIS data and a companion to Track the Tube. The browser streams AIS reports straight from Open Waters, with no server or API key, and ships glide between reports by dead reckoning, easing into each new fix without jumping or reversing. Includes search, filters by ship type, ship cards with a follow mode, and dark and light maps.',
		technologies: ['React', 'TypeScript', 'deck.gl', 'MapLibre', 'AIS', 'Server-Sent Events', 'Vite'],
		videoUrl: TrackTheShipVideo,
	},
	{
		title: 'Human Maintenance Manual',
		category: 'AI health OS · Side project',
		imageUrl: HumanMaintenanceManual,
		webLink: null,
		githubLink: 'https://github.com/imanwarsame/human-maintenance-manual',
		description:
			'A personal health OS built for one user. Claude is the intelligence layer, writing daily meal plans and coaching notes; the app handles logging for nutrition, hydration, activity and recovery. A full-stack monorepo with an MCP server powering the Claude integration.',
		technologies: [
			'React',
			'TypeScript',
			'Supabase',
			'Express',
			'Tailwind',
			'Claude MCP',
			'Strava API',
		],
		videoUrl: null,
	},
	{
		title: 'LEAP',
		category: 'Cost-benefit analysis · Confidential',
		imageUrl: null,
		visual: 'timeline',
		confidential: true,
		webLink: null,
		githubLink: null,
		description:
			'A web tool for cost-benefit analysis built around liveability and place indicators. I led the team and owned client requirements. Features include project controls with Entra ID, a timeline that snapshots every change and sensitivity and tipping-point analyses. Details are confidential.',
		technologies: [
			'React',
			'TypeScript',
			'ASP.NET',
			'C#',
			'Mantine',
			'SQL Server',
			'Azure',
			'Entity Framework',
		],
		videoUrl: null,
	},
	{
		title: 'WASP',
		category: 'Geotechnical design · Confidential',
		imageUrl: null,
		visual: 'retaining-wall',
		confidential: true,
		webLink: null,
		githubLink: null,
		description:
			'A desktop app that automates the design of single and twin embedded retaining walls, integrated with PLAXIS 2D through Python. I led a team of three developers and owned budget and planning. Details are confidential.',
		technologies: ['Avalonia', 'C#', 'MVVM', 'Python', 'PLAXIS'],
		videoUrl: null,
	},
	{
		title: 'Energy Planner',
		category: 'Urban energy · Side project',
		imageUrl: EnergyPlanner,
		webLink: 'https://energy-planner.netlify.app/',
		githubLink: 'https://github.com/imanwarsame/cityenergyplanner',
		description:
			'A web app that finds the best places for renewable energy installations in urban areas.',
		technologies: ['TypeScript', 'React', 'Mapbox', 'Mantine', 'Vite'],
		videoUrl: EnergyPlannerVideo,
	},
	{
		title: 'Garviz',
		category: 'Landing page · Side project',
		imageUrl: Garviz,
		webLink: 'https://garviz.netlify.app/',
		githubLink: 'https://github.com/imanwarsame/garvizlanding',
		description:
			'Landing page for Garviz, a platform for gathering, visualising and analysing football data.',
		technologies: ['React', 'MUI', 'TypeScript', 'Vite'],
		videoUrl: null,
	},
];

export const featuredProjects = projects.filter((p) => p.featured);
export const moreProjects = projects.filter((p) => !p.featured);

/** Talks, shown in Credentials. */
export const speaking = {
	primary: ['Institution of Civil Engineers', 'SpeckleCon', 'Shape to Fabrication'],
	secondary: ['Institution of Structural Engineers', 'Smart Manufacturing Week'],
	talkUrl: 'https://www.youtube.com/watch?v=DDYjs0L6Maw',
	storyUrl:
		'https://speckle.systems/customer-stories/automating-engineering-design-with-speckle-at-ramboll/',
};
