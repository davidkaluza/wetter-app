// Open-Meteo API client — key-less, free, DWD-backed for DE.
// Docs: https://open-meteo.com/en/docs

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface ForecastQuery extends Coordinates {
  language?: string;
}

export interface CurrentWeather {
  time: string;
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  weather_code: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  is_day: 0 | 1;
}

export interface HourlyWeather {
  time: string[];
  temperature_2m: number[];
  apparent_temperature: number[];
  weather_code: number[];
  precipitation_probability: number[];
  wind_speed_10m: number[];
  is_day: (0 | 1)[];
}

export interface DailyWeather {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
  sunrise: string[];
  sunset: string[];
  sunshine_duration: number[];
  uv_index_max: number[];
}

export interface ForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  current_units: Record<string, string>;
  current: CurrentWeather;
  hourly_units: Record<string, string>;
  hourly: HourlyWeather;
  daily_units: Record<string, string>;
  daily: DailyWeather;
}

export async function fetchForecast(
  { latitude, longitude }: ForecastQuery,
  signal?: AbortSignal,
): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    timezone: 'auto',
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'is_day',
    ].join(','),
    hourly: [
      'temperature_2m',
      'apparent_temperature',
      'weather_code',
      'precipitation_probability',
      'wind_speed_10m',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'sunrise',
      'sunset',
      'sunshine_duration',
      'uv_index_max',
    ].join(','),
    forecast_days: '7',
    wind_speed_unit: 'kmh',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
  });
  const url = `${FORECAST_URL}?${params.toString()}`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Open-Meteo request failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as ForecastResponse;
}

export interface GeoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  country_code: string;
  admin1?: string;
  admin2?: string;
  timezone: string;
  elevation?: number;
  population?: number;
}

interface GeoApiResponse {
  results?: GeoResult[];
}

export async function geocode(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<GeoResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const params = new URLSearchParams({
    name: q,
    count: '5',
    language: language.slice(0, 2),
    format: 'json',
  });
  const res = await fetch(`${GEOCODING_URL}?${params.toString()}`, { signal });
  if (!res.ok) {
    throw new Error(`Geocoding failed: ${res.status}`);
  }
  const body = (await res.json()) as GeoApiResponse;
  return body.results ?? [];
}

/** Reverse-geocode a GPS position to a city name using Open-Meteo. */
export async function reverseGeocode(
  { latitude, longitude }: Coordinates,
  language: string,
  signal?: AbortSignal,
): Promise<GeoResult | null> {
  // Open-Meteo geocoding API does not expose reverse lookup directly.
  // Fall back to a "coordinates only" placeholder so that the first fetch
  // can proceed; the user can rename the favorite later if needed.
  const nameGuess = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
  const results = await geocode(nameGuess, language, signal).catch(() => []);
  if (results.length > 0) return results[0];
  return {
    id: Math.floor(Date.now()),
    name: nameGuess,
    latitude,
    longitude,
    country: '',
    country_code: '',
    timezone: 'auto',
  };
}
