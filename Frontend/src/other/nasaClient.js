const NASA_BASE = 'https://api.nasa.gov/neo/rest/v1';
const API_KEY = import.meta.env.VITE_NASA_API_KEY;

if (!API_KEY) {
  // Intentionally not throwing; allow app to render with clear console signal
  console.warn('VITE_NASA_API_KEY is not set. Add it to Frontend/.env');
}

export async function fetchNeoBrowsePage(page = 0, size = 20) {
  const url = `${NASA_BASE}/neo/browse?page=${page}&size=${size}&api_key=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`NASA browse failed: ${res.status} ${text}`);
  }
  return res.json();
}

export function mapNeoItemToAsteroid(item) {
  const closeApproach = item?.close_approach_data?.[0] || {};
  const velocityKps = Number(closeApproach?.relative_velocity?.kilometers_per_second || 0);
  const missAstronomical = Number(closeApproach?.miss_distance?.astronomical || 0);
  const diameterKm = Number(item?.estimated_diameter?.kilometers?.estimated_diameter_max || 1);
  const orbitBody = item?.orbital_data?.orbit_class?.orbit_class_type || 'N/A';

  return {
    id: item?.id,
    name: item?.name,
    closeApproachDate: closeApproach?.close_approach_date || 'N/A',
    relativeVelocity: velocityKps,
    missDistance: missAstronomical,
    diameter: diameterKm,
    orbitBody,
  };
}


