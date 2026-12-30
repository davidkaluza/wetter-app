import { useQuery } from '@tanstack/react-query';
import { fetchPlaceImage, type PlaceImage } from '../services/place-image';
import type { Location } from '../stores/favorites';
import { cacheGet, cacheSet } from '../lib/idb';

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Photo for a location; `null` when Wikipedia has none. Cache-first, as photos rarely change. */
export function usePlaceImage(location: Location | null) {
  return useQuery({
    queryKey: ['place-image', location?.id],
    queryFn: async ({ signal }): Promise<PlaceImage | null> => {
      if (!location) return null;
      const key = `img:v1:${location.id}`;
      const cached = await cacheGet<PlaceImage | null>(key);
      if (cached && Date.now() - cached.fetchedAt < MAX_AGE_MS) return cached.data;
      try {
        const image = await fetchPlaceImage(location, signal);
        await cacheSet(key, image);
        return image;
      } catch (err) {
        if (cached) return cached.data;
        throw err;
      }
    },
    enabled: location !== null,
    staleTime: Infinity,
  });
}
