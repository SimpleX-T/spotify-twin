import type { Place } from "./types";

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function latLonBoundingBox(lat: number, lon: number, radiusKm: number) {
  const dLat = radiusKm / 111.32;
  const cosLat = Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  const dLon = radiusKm / (111.32 * cosLat);
  return {
    minLat: lat - dLat,
    maxLat: lat + dLat,
    minLon: lon - dLon,
    maxLon: lon + dLon,
  };
}

/** Curated built-in fallback cities for instant offline/test resolution. */
export const BUILTIN_PLACES: Place[] = [
  { name: "Almaty", country: "Kazakhstan", countryCode: "KZ", lat: 43.2567, lon: 76.9286 },
  { name: "Astana", country: "Kazakhstan", countryCode: "KZ", lat: 51.1694, lon: 71.4491 },
  { name: "Lagos", country: "Nigeria", countryCode: "NG", lat: 6.5244, lon: 3.3792 },
  { name: "Abuja", country: "Nigeria", countryCode: "NG", lat: 9.0765, lon: 7.3986 },
  { name: "London", country: "United Kingdom", countryCode: "GB", lat: 51.5074, lon: -0.1278 },
  { name: "Manchester", country: "United Kingdom", countryCode: "GB", lat: 53.4808, lon: -2.2426 },
  { name: "New York", admin1: "New York", country: "United States", countryCode: "US", lat: 40.7128, lon: -74.006 },
  { name: "Los Angeles", admin1: "California", country: "United States", countryCode: "US", lat: 34.0522, lon: -118.2437 },
  { name: "Chicago", admin1: "Illinois", country: "United States", countryCode: "US", lat: 41.8781, lon: -87.6298 },
  { name: "Austin", admin1: "Texas", country: "United States", countryCode: "US", lat: 30.2672, lon: -97.7431 },
  { name: "Toronto", admin1: "Ontario", country: "Canada", countryCode: "CA", lat: 43.6532, lon: -79.3832 },
  { name: "Montreal", admin1: "Quebec", country: "Canada", countryCode: "CA", lat: 45.5017, lon: -73.5673 },
  { name: "Vancouver", admin1: "British Columbia", country: "Canada", countryCode: "CA", lat: 49.2827, lon: -123.1207 },
  { name: "Tokyo", country: "Japan", countryCode: "JP", lat: 35.6762, lon: 139.6503 },
  { name: "Osaka", country: "Japan", countryCode: "JP", lat: 34.6937, lon: 135.5023 },
  { name: "Seoul", country: "South Korea", countryCode: "KR", lat: 37.5665, lon: 126.978 },
  { name: "Busan", country: "South Korea", countryCode: "KR", lat: 35.1796, lon: 129.0756 },
  { name: "Berlin", country: "Germany", countryCode: "DE", lat: 52.52, lon: 13.405 },
  { name: "Munich", country: "Germany", countryCode: "DE", lat: 48.1351, lon: 11.582 },
  { name: "Paris", country: "France", countryCode: "FR", lat: 48.8566, lon: 2.3522 },
  { name: "Lyon", country: "France", countryCode: "FR", lat: 45.764, lon: 4.8357 },
  { name: "Madrid", country: "Spain", countryCode: "ES", lat: 40.4168, lon: -3.7038 },
  { name: "Barcelona", country: "Spain", countryCode: "ES", lat: 41.3874, lon: 2.1686 },
  { name: "Amsterdam", country: "Netherlands", countryCode: "NL", lat: 52.3676, lon: 4.9041 },
  { name: "Stockholm", country: "Sweden", countryCode: "SE", lat: 59.3293, lon: 18.0686 },
  { name: "Warsaw", country: "Poland", countryCode: "PL", lat: 52.2297, lon: 21.0122 },
  { name: "Milan", country: "Italy", countryCode: "IT", lat: 45.4642, lon: 9.19 },
  { name: "Rome", country: "Italy", countryCode: "IT", lat: 41.9028, lon: 12.4964 },
  { name: "Istanbul", country: "Turkey", countryCode: "TR", lat: 41.0082, lon: 28.9784 },
  { name: "São Paulo", country: "Brazil", countryCode: "BR", lat: -23.5505, lon: -46.6333 },
  { name: "Rio de Janeiro", country: "Brazil", countryCode: "BR", lat: -22.9068, lon: -43.1729 },
  { name: "Buenos Aires", country: "Argentina", countryCode: "AR", lat: -34.6037, lon: -58.3816 },
  { name: "Mexico City", country: "Mexico", countryCode: "MX", lat: 19.4326, lon: -99.1332 },
  { name: "Bogotá", country: "Colombia", countryCode: "CO", lat: 4.711, lon: -74.0721 },
  { name: "Santiago", country: "Chile", countryCode: "CL", lat: -33.4489, lon: -70.6693 },
  { name: "Sydney", country: "Australia", countryCode: "AU", lat: -33.8688, lon: 151.2093 },
  { name: "Melbourne", country: "Australia", countryCode: "AU", lat: -37.8136, lon: 144.9631 },
  { name: "Auckland", country: "New Zealand", countryCode: "NZ", lat: -36.8485, lon: 174.7633 },
  { name: "Mumbai", country: "India", countryCode: "IN", lat: 19.076, lon: 72.8777 },
  { name: "Bengaluru", country: "India", countryCode: "IN", lat: 12.9716, lon: 77.5946 },
  { name: "Manila", country: "Philippines", countryCode: "PH", lat: 14.5995, lon: 120.9842 },
  { name: "Jakarta", country: "Indonesia", countryCode: "ID", lat: -6.2088, lon: 106.8456 },
  { name: "Singapore", country: "Singapore", countryCode: "SG", lat: 1.3521, lon: 103.8198 },
  { name: "Bangkok", country: "Thailand", countryCode: "TH", lat: 13.7563, lon: 100.5018 },
  { name: "Nairobi", country: "Kenya", countryCode: "KE", lat: -1.2921, lon: 36.8219 },
  { name: "Cape Town", country: "South Africa", countryCode: "ZA", lat: -33.9249, lon: 18.4241 },
  { name: "Cairo", country: "Egypt", countryCode: "EG", lat: 30.0444, lon: 31.2357 },
  { name: "Accra", country: "Ghana", countryCode: "GH", lat: 5.6037, lon: -0.187 },
  { name: "Dublin", country: "Ireland", countryCode: "IE", lat: 53.3498, lon: -6.2603 },
  { name: "Lisbon", country: "Portugal", countryCode: "PT", lat: 38.7223, lon: -9.1393 },
  { name: "Tbilisi", country: "Georgia", countryCode: "GE", lat: 41.7151, lon: 44.8271 },
];

function searchBuiltinPlaces(query: string, limit = 8): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return BUILTIN_PLACES.slice(0, limit);
  const terms = q.split(/[,\s]+/).filter(Boolean);
  return BUILTIN_PLACES.filter((p) => {
    const hay = `${p.name} ${p.admin1 ?? ""} ${p.country} ${p.countryCode}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  }).slice(0, limit);
}

interface OpenMeteoResult {
  name: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
}

export interface GeoCacheAdapter {
  get(key: string): Promise<Place[] | null>;
  set(key: string, places: Place[]): Promise<void>;
}

/**
 * Searches cities via cache → Open-Meteo Geocoding API → built-in city list fallback.
 */
export async function searchPlaces(
  query: string,
  cache?: GeoCacheAdapter,
  limit = 6
): Promise<Place[]> {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (normalized.length < 2) return [];

  if (cache) {
    const cached = await cache.get(normalized);
    if (cached && cached.length > 0) return cached.slice(0, limit);
  }

  // Try Open-Meteo geocoding with a tight timeout
  try {
    // Open-Meteo works best with the city name before any comma
    const cityPart = query.split(",")[0].trim();
    const countryFilter = query.includes(",") ? query.split(",").slice(1).join(" ").trim().toLowerCase() : "";

    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", cityPart);
    url.searchParams.set("count", String(Math.max(limit, 8)));
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url.toString(), { signal: controller.signal });
      if (res.ok) {
        const json = (await res.json()) as { results?: OpenMeteoResult[] };
        let places: Place[] = (json.results ?? [])
          .filter((r) => r.country && r.country_code)
          .map((r) => ({
            name: r.name,
            admin1: r.admin1 ?? null,
            country: r.country!,
            countryCode: r.country_code!.toUpperCase(),
            lat: r.latitude,
            lon: r.longitude,
          }));

        if (countryFilter) {
          const filtered = places.filter(
            (p) =>
              p.country.toLowerCase().includes(countryFilter) ||
              p.countryCode.toLowerCase() === countryFilter
          );
          if (filtered.length > 0) places = filtered;
        }

        if (places.length > 0) {
          if (cache) await cache.set(normalized, places).catch(() => {});
          return places.slice(0, limit);
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Fall back gracefully to built-in places
  }

  return searchBuiltinPlaces(query, limit);
}

export async function resolveCityCountry(
  city: string | null,
  country: string | null,
  cache?: GeoCacheAdapter
): Promise<Place | null> {
  if (!city) return null;
  const query = country ? `${city}, ${country}` : city;
  const builtin = searchBuiltinPlaces(query, 1);
  if (builtin.length > 0) return builtin[0];

  const remote = await searchPlaces(query, cache, 1);
  return remote[0] ?? null;
}
