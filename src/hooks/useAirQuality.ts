import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { fetchAirQuality, type AirQualityResponse } from '../services/open-meteo';
import type { Location } from '../stores/favorites';
import { cacheGet, cacheSet } from '../lib/idb';

interface CachedAQ {
  response: AirQualityResponse;
  fetchedAt: number;
}

export interface AirQualityData {
  response: AirQualityResponse;
  fetchedAt: number;
  fromCache: boolean;
}

const KEY = (loc: Location) =>
  `aq:${loc.id}:${loc.latitude.toFixed(3)}:${loc.longitude.toFixed(3)}`;

export function useAirQuality(
  location: Location | null,
): UseQueryResult<AirQualityData> {
  return useQuery({
    queryKey: ['air-quality', location?.id, location?.latitude, location?.longitude],
    queryFn: async ({ signal }) => {
      if (!location) throw new Error('No location');
      const key = KEY(location);
      try {
        const response = await fetchAirQuality(
          { latitude: location.latitude, longitude: location.longitude },
          signal,
        );
        const result: AirQualityData = {
          response,
          fetchedAt: Date.now(),
          fromCache: false,
        };
        await cacheSet<CachedAQ>(key, { response, fetchedAt: result.fetchedAt });
        return result;
      } catch (err) {
        const cached = await cacheGet<CachedAQ>(key);
        if (cached) {
          return {
            response: cached.data.response,
            fetchedAt: cached.data.fetchedAt,
            fromCache: true,
          } satisfies AirQualityData;
        }
        throw err;
      }
    },
    enabled: location !== null,
    staleTime: 30 * 60 * 1000, // 30 minutes — AQ updates less often than weather
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
}
