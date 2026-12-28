import { describe, it, expect, beforeEach } from 'vitest';
import { useFavoritesStore } from './favorites';
import type { GeoResult } from '../services/open-meteo';

function reset() {
  localStorage.clear();
  useFavoritesStore.setState({ favorites: [], activeIndex: 0, hydrated: false });
}

const HAMBURG: GeoResult = {
  id: 1,
  name: 'Hamburg',
  latitude: 53.55,
  longitude: 10.0,
  country: 'Germany',
  country_code: 'DE',
  admin1: 'Hamburg',
  timezone: 'Europe/Berlin',
};

describe('favorites store', () => {
  beforeEach(reset);

  it('hydrates with a default location when storage is empty', () => {
    useFavoritesStore.getState().hydrate();
    const state = useFavoritesStore.getState();
    expect(state.favorites).toHaveLength(1);
    expect(state.favorites[0]?.name).toBe('Berlin');
    expect(state.activeIndex).toBe(0);
  });

  it('adds a new location and activates it', () => {
    useFavoritesStore.getState().hydrate();
    useFavoritesStore.getState().add(HAMBURG);
    const state = useFavoritesStore.getState();
    expect(state.favorites).toHaveLength(2);
    expect(state.getActive()?.name).toBe('Hamburg');
  });

  it('de-duplicates when the same coordinates are added again', () => {
    useFavoritesStore.getState().hydrate();
    useFavoritesStore.getState().add(HAMBURG);
    useFavoritesStore.getState().add(HAMBURG);
    expect(useFavoritesStore.getState().favorites).toHaveLength(2);
  });

  it('removes and reorders', () => {
    useFavoritesStore.getState().hydrate();
    useFavoritesStore.getState().add(HAMBURG);
    const favs = useFavoritesStore.getState().favorites;
    useFavoritesStore.getState().move(0, 1);
    const reordered = useFavoritesStore.getState().favorites;
    expect(reordered[0]?.id).toBe(favs[1]?.id);
    useFavoritesStore.getState().remove(reordered[0]!.id);
    expect(useFavoritesStore.getState().favorites).toHaveLength(1);
  });
});
