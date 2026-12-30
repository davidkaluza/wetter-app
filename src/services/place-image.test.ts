import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchPlaceImage, isPhoto } from './place-image';

const place = { name: 'Neustadt', latitude: 50, longitude: 10 };
const info = {
  imageinfo: [
    {
      url: 'https://upload.wikimedia.org/o.jpg',
      thumburl: 'https://upload.wikimedia.org/t.jpg',
      descriptionurl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
      extmetadata: {
        Artist: { value: '<a href="//x">Erika Muster</a>' },
        LicenseShortName: { value: 'CC BY-SA 4.0' },
      },
    },
  ],
};

function mockPages(...responses: unknown[][]) {
  const fn = vi.fn<typeof fetch>();
  for (const pages of responses) {
    fn.mockResolvedValueOnce(new Response(JSON.stringify({ query: { pages } })));
  }
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('place-image', () => {
  it('accepts photos but not maps, arms or vector graphics', () => {
    expect(isPhoto('Skyline_Berlin.jpg')).toBe(true);
    expect(isPhoto('Wappen_Berlin.jpg')).toBe(false);
    expect(isPhoto('Berlin_in_Germany.svg')).toBe(false);
    expect(isPhoto(undefined)).toBe(false);
  });

  it('uses the article of the place and strips HTML from the credit', async () => {
    const fetchMock = mockPages(
      [{ title: 'Neustadt', pageimage: 'A.jpg', coordinates: [{ lat: 50.01, lon: 10 }] }],
      [info],
    );
    expect(await fetchPlaceImage(place)).toEqual({
      url: 'https://upload.wikimedia.org/t.jpg',
      author: 'Erika Muster',
      license: 'CC BY-SA 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('ignores a namesake far away and takes the most notable place nearby', async () => {
    const fetchMock = mockPages(
      [{ title: 'Neustadt', pageimage: 'Far.jpg', coordinates: [{ lat: 54, lon: 10 }] }],
      [
        { title: 'B', pageimage: 'B.jpg', length: 900, coordinates: [{ lat: 50.05, lon: 10 }] },
        { title: 'C', pageimage: 'C.jpg', length: 5000, coordinates: [{ lat: 50.01, lon: 10 }] },
      ],
      [info],
    );
    await fetchPlaceImage(place);
    expect(String(fetchMock.mock.calls[2]![0])).toContain('File%3AC.jpg');
  });

  it('returns null when there is no photo nearby', async () => {
    mockPages([], []);
    expect(await fetchPlaceImage(place)).toBeNull();
  });
});
