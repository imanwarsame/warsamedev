/**
 * Photography data.
 *
 * To add a photo: drop a JPG named P<number>.jpg into src/assets/Photos, run
 * `python3 scripts/make-photo-thumbs.py`, and paste its printed line into `entries` below.
 * Originals open in the lightbox; the 1000px WebP thumbnails are used in grids.
 */

const originals = import.meta.glob<string>('../../assets/Photos/*.jpg', {
	eager: true,
	import: 'default',
});
const thumbnails = import.meta.glob<string>('../../assets/Photos/thumbs/*.webp', {
	eager: true,
	import: 'default',
});

export interface Photo {
	id: number;
	title?: string;
	src: string;
	thumb: string;
	width: number;
	height: number;
}

interface Entry {
	file: string;
	width: number;
	height: number;
	title?: string;
}

const entries: Entry[] = [
	{ file: 'P1', width: 1920, height: 1280 },
	{ file: 'P2', width: 1920, height: 1265 },
	{ file: 'P3', width: 2560, height: 1707 },
	{ file: 'P4', width: 1920, height: 1343 },
	{ file: 'P5', width: 1588, height: 1080 },
	{ file: 'P6', width: 1920, height: 1280 },
	{ file: 'P7', width: 1920, height: 1280 },
	{ file: 'P8', width: 1920, height: 1280 },
	{ file: 'P9', width: 1920, height: 1280 },
	{ file: 'P10', width: 1920, height: 1280 },
	{ file: 'P11', width: 1920, height: 1280 },
	{ file: 'P12', width: 1920, height: 1280 },
	{ file: 'P13', width: 1920, height: 1280 },
	{ file: 'P14', width: 1920, height: 1280 },
	{ file: 'P15', width: 1920, height: 1280 },
	{ file: 'P16', width: 1920, height: 1324 },
	{ file: 'P17', width: 1920, height: 1280 },
	{ file: 'P18', width: 2560, height: 1707 },
	{ file: 'P19', width: 1920, height: 1280 },
	{ file: 'P20', width: 1920, height: 1280 },
	{ file: 'P21', width: 1920, height: 1280 },
	{ file: 'P22', width: 1920, height: 1500 },
	{ file: 'P23', width: 1920, height: 1280 },
	{ file: 'P25', width: 1920, height: 1280 },
	{ file: 'P26', width: 1920, height: 1280 },
	{ file: 'P27', width: 1920, height: 1280 },
	{ file: 'P28', width: 1920, height: 1280 },
	{ file: 'P29', width: 1920, height: 1280 },
	{ file: 'P30', width: 1000, height: 1500 },
	{ file: 'P31', width: 1920, height: 1280 },
	{ file: 'P32', width: 1920, height: 1190 },
	{ file: 'P33', width: 1920, height: 1280 },
	{ file: 'P34', width: 1920, height: 1197 },
	{ file: 'P35', width: 1920, height: 1280 },
	{ file: 'P36', width: 1920, height: 1280 },
	{ file: 'P37', width: 858, height: 1500 },
	{ file: 'P38', width: 1920, height: 1280 },
	{ file: 'P39', width: 1920, height: 1546 },
	{ file: 'P40', width: 1920, height: 1280 },
	{ file: 'P41', width: 1920, height: 1280 },
	{ file: 'P42', width: 1920, height: 1280 },
	{ file: 'P43', width: 1920, height: 1280 },
	{ file: 'P44', width: 1920, height: 1280 },
	{ file: 'P45', width: 1920, height: 1280 },
	{ file: 'P46', width: 1000, height: 1500 },
	{ file: 'P47', width: 1920, height: 1280 },
	{ file: 'P48', width: 1920, height: 1280 },
	{ file: 'P49', width: 1920, height: 1280 },
	{ file: 'P50', width: 1920, height: 1280 },
	{ file: 'P51', width: 1920, height: 1280 },
	{ file: 'P52', width: 1920, height: 1280 },
	{ file: 'P53', width: 1707, height: 2560 },
	{ file: 'P54', width: 1920, height: 1280 },
	{ file: 'P55', width: 1920, height: 1280 },
	{ file: 'P56', width: 1920, height: 1280 },
	{ file: 'P57', width: 1920, height: 1280 },
	{ file: 'P58', width: 1920, height: 1280 },
];

export const photos: Photo[] = entries.map((e, i) => {
	const src = originals[`../../assets/Photos/${e.file}.jpg`];
	return {
		id: i + 1,
		title: e.title,
		src,
		thumb: thumbnails[`../../assets/Photos/thumbs/${e.file}.webp`] ?? src,
		width: e.width,
		height: e.height,
	};
});

/** Architecture-led selection shown on the home page, in display order. */
const featuredFiles = ['P6', 'P36', 'P33', 'P56', 'P3'];
export const featuredPhotos: Photo[] = featuredFiles
	.map((file) => photos[entries.findIndex((e) => e.file === file)])
	.filter(Boolean);
