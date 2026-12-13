import * as THREE from 'three';

/**
 * Geography for the journey scene. BOUNDS and LAT_REF must match scripts/build-journey-map.py,
 * which rasterised the land and urban areas into src/assets/journey-map.webp.
 */
export const BOUNDS = { lon0: -4.5, lon1: 15.5, lat0: 49.2, lat1: 58.0 };
export const LAT_REF = 53.6;

/** World units per degree of latitude. */
const SCALE = 4;
const COS_REF = Math.cos((LAT_REF * Math.PI) / 180);
const LON_C = (BOUNDS.lon0 + BOUNDS.lon1) / 2;
const LAT_C = (BOUNDS.lat0 + BOUNDS.lat1) / 2;

/** Size of the map plane in world units. */
export const MAP_W = (BOUNDS.lon1 - BOUNDS.lon0) * COS_REF * SCALE;
export const MAP_D = (BOUNDS.lat1 - BOUNDS.lat0) * SCALE;

/** Longitude and latitude to a point on the ground (y = 0); north is -z. */
export function toWorld(lon: number, lat: number, y = 0): THREE.Vector3 {
	return new THREE.Vector3((lon - LON_C) * COS_REF * SCALE, y, -(lat - LAT_C) * SCALE);
}

export interface Stop {
	name: string;
	/** What happened here */
	note: string;
	coords: string;
	lon: number;
	lat: number;
}

export const STOPS: Stop[] = [
	// The route starts in West London, where Iman grew up.
	{
		name: 'London',
		note: 'Born and raised',
		coords: '51.51° N  0.30° W',
		lon: -0.305,
		lat: 51.511,
	},
	{
		name: 'Southampton',
		note: 'Where I became an engineer',
		coords: '50.91° N  1.40° W',
		lon: -1.404,
		lat: 50.909,
	},
	{
		name: 'København',
		note: 'Where I’m building now',
		coords: '55.68° N  12.57° E',
		lon: 12.568,
		lat: 55.676,
	},
];
