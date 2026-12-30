// Place photos from Wikipedia / Wikimedia Commons — key-less, CORS-enabled.
// Docs: https://www.mediawiki.org/wiki/API:Geosearch
import type { Coordinates } from './open-meteo';

// English on purpose: German articles lead with the coat of arms, English ones
// with a city photo. Local names such as "München" resolve via redirects.
const API_URL = 'https://en.wikipedia.org/w/api.php';
// One of Wikimedia's standard thumbnail widths; others may be refused.
const WIDTH = '1920';
const MAX_TITLE_DISTANCE_KM = 25;

export interface PlaceImage {
  url: string;
  /** Attribution is a licence requirement for most Commons photos. */
  author: string;
  license: string;
  sourceUrl: string;
}

interface WikiPage {
  title: string;
  /** Article size in bytes, used as a rough measure of how notable a place is. */
  length?: number;
  pageimage?: string;
  coordinates?: { lat: number; lon: number }[];
  imageinfo?: {
    url: string;
    thumburl?: string;
    descriptionurl: string;
    extmetadata?: Record<string, { value: string } | undefined>;
  }[];
}

async function query(params: Record<string, string>, signal?: AbortSignal): Promise<WikiPage[]> {
  const search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    origin: '*',
    ...params,
  });
  const res = await fetch(`${API_URL}?${search.toString()}`, { signal });
  if (!res.ok) throw new Error(`Wikipedia request failed: ${res.status}`);
  const body = (await res.json()) as {
    error?: { info: string };
    query?: { pages?: WikiPage[] };
  };
  // MediaWiki reports errors with HTTP 200.
  if (body.error) throw new Error(`Wikipedia: ${body.error.info}`);
  return body.query?.pages ?? [];
}

/** Lead images are often maps, flags or coats of arms; keep real photos only. */
export function isPhoto(file: string | undefined): file is string {
  return (
    !!file &&
    /\.jpe?g$/i.test(file) &&
    !/(^|[\s_-])(karte|map|wappen|flagge?|logo|coat)([\s_.-]|$)/i.test(file)
  );
}

function distanceKm(page: WikiPage, { latitude, longitude }: Coordinates): number {
  const c = page.coordinates?.[0];
  if (!c) return Infinity;
  const dx = (c.lon - longitude) * Math.cos((latitude * Math.PI) / 180);
  return Math.hypot(c.lat - latitude, dx) * 111;
}

const text = (html: string | undefined) =>
  new DOMParser().parseFromString(html ?? '', 'text/html').body.textContent?.trim() ?? '';

export async function fetchPlaceImage(
  place: Coordinates & { name: string },
  signal?: AbortSignal,
): Promise<PlaceImage | null> {
  const props = { prop: 'pageimages|coordinates', piprop: 'name' };

  // The place's own article first; the distance rules out namesakes.
  const own = await query({ ...props, titles: place.name, redirects: '1' }, signal);
  let file = own.find(
    (p) => isPhoto(p.pageimage) && distanceKm(p, place) < MAX_TITLE_DISTANCE_KM,
  )?.pageimage;

  if (!file) {
    // ~1 km precision is plenty here and keeps the exact GPS position private.
    const near = await query(
      {
        ...props,
        prop: `${props.prop}|info`,
        generator: 'geosearch',
        ggscoord: `${place.latitude.toFixed(2)}|${place.longitude.toFixed(2)}`,
        ggsradius: '10000',
        ggslimit: '50',
        pilimit: '50',
        colimit: '50',
      },
      signal,
    );
    file = near
      .filter((p) => isPhoto(p.pageimage))
      .sort((a, b) => (b.length ?? 0) - (a.length ?? 0))[0]?.pageimage;
  }
  if (!file) return null;

  const [page] = await query(
    {
      prop: 'imageinfo',
      titles: `File:${file}`,
      iiprop: 'url|extmetadata',
      iiextmetadatafilter: 'Artist|LicenseShortName',
      iiurlwidth: WIDTH,
    },
    signal,
  );
  const info = page?.imageinfo?.[0];
  if (!info) return null;
  return {
    url: info.thumburl ?? info.url,
    author: text(info.extmetadata?.Artist?.value),
    license: text(info.extmetadata?.LicenseShortName?.value),
    sourceUrl: info.descriptionurl,
  };
}
