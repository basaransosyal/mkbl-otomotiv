import { ISiteSettings } from './settings';
import { Vehicle } from './data';

let settingsCache: ISiteSettings | null = null;
let settingsPromise: Promise<ISiteSettings | null> | null = null;
let settingsFetchedAt = 0;

let vehiclesCache: Vehicle[] | null = null;
let vehiclesPromise: Promise<Vehicle[]> | null = null;
let vehiclesFetchedAt = 0;

const CACHE_TTL_MS = 30_000;

export function primeClientSettingsCache(settings: ISiteSettings) {
  if (!settingsCache) {
    settingsCache = settings;
    settingsFetchedAt = Date.now();
  }
}

export function primeClientVehiclesCache(vehicles: Vehicle[]) {
  if (!vehiclesCache && Array.isArray(vehicles) && vehicles.length > 0) {
    vehiclesCache = vehicles;
    vehiclesFetchedAt = Date.now();
  }
}

export function invalidateClientSettingsCache() {
  settingsCache = null;
  settingsPromise = null;
  settingsFetchedAt = 0;
}

export async function getClientSettings(force = false): Promise<ISiteSettings | null> {
  const now = Date.now();
  if (!force && settingsCache && now - settingsFetchedAt < CACHE_TTL_MS) {
    return settingsCache;
  }
  if (!force && settingsPromise) {
    return settingsPromise;
  }

  settingsPromise = fetch('/api/settings')
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && typeof data === 'object') {
        settingsCache = data as ISiteSettings;
        settingsFetchedAt = Date.now();
        return settingsCache;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      settingsPromise = null;
    });

  return settingsPromise;
}

export async function getClientVehicles(force = false): Promise<Vehicle[]> {
  const now = Date.now();
  if (!force && vehiclesCache && now - vehiclesFetchedAt < CACHE_TTL_MS) {
    return vehiclesCache;
  }
  if (!force && vehiclesPromise) {
    return vehiclesPromise;
  }

  vehiclesPromise = fetch('/api/vehicles')
    .then((res) => (res.ok ? res.json() : []))
    .then((data) => {
      if (Array.isArray(data)) {
        vehiclesCache = data as Vehicle[];
        vehiclesFetchedAt = Date.now();
        return vehiclesCache;
      }
      return [];
    })
    .catch(() => [])
    .finally(() => {
      vehiclesPromise = null;
    });

  return vehiclesPromise;
}
