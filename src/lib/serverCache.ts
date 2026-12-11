import { prisma } from './prisma';
import {
  Vehicle,
  GallerySlideItem,
  getVehiclesStore,
  getGallerySlidesStore,
  normalizeVehiclePrice,
} from './data';
import {
  ISiteSettings,
  DEFAULT_SITE_SETTINGS,
  getSiteSettingsStore,
} from './settings';

interface ServerCacheStore {
  settings?: { data: ISiteSettings; expiresAt: number };
  vehicles?: { data: Vehicle[]; expiresAt: number };
  gallery?: { data: GallerySlideItem[]; expiresAt: number };
  homeBlocks?: { data: any[]; expiresAt: number };
}

const globalForCache = globalThis as unknown as {
  __mkblServerCache?: ServerCacheStore;
};

const cacheStore: ServerCacheStore =
  globalForCache.__mkblServerCache ?? (globalForCache.__mkblServerCache = {});

const TTL_MS = 60_000; // 60 seconds

export function invalidateServerSettings() {
  delete cacheStore.settings;
}

export function invalidateServerVehicles() {
  delete cacheStore.vehicles;
}

export function invalidateServerGallery() {
  delete cacheStore.gallery;
}

export function invalidateServerPages() {
  delete cacheStore.homeBlocks;
}

export async function getCachedServerSettings(): Promise<ISiteSettings> {
  const now = Date.now();
  if (cacheStore.settings && cacheStore.settings.expiresAt > now) {
    return cacheStore.settings.data;
  }

  try {
    const settings =
      (await prisma.siteSettings.findUnique({ where: { id: 'default' } })) ||
      (await prisma.siteSettings.findFirst());

    if (settings) {
      const serialized = JSON.parse(JSON.stringify(settings));
      const merged: ISiteSettings = { ...DEFAULT_SITE_SETTINGS, ...serialized };
      cacheStore.settings = { data: merged, expiresAt: now + TTL_MS };
      return merged;
    }
  } catch (error) {
    console.warn('Server settings cache fallback:', error);
  }

  return { ...DEFAULT_SITE_SETTINGS, ...getSiteSettingsStore() };
}

export async function getCachedServerVehicles(): Promise<Vehicle[]> {
  const now = Date.now();
  if (cacheStore.vehicles && cacheStore.vehicles.expiresAt > now) {
    return cacheStore.vehicles.data;
  }

  try {
    const dbVehicles = await prisma.vehicle.findMany({
      orderBy: { createdAt: 'desc' },
    });

    if (dbVehicles && dbVehicles.length > 0) {
      const formatted: Vehicle[] = dbVehicles.map((v) => ({
        id: v.id,
        name: v.name,
        tagline: v.tagline,
        category: (v.category as Vehicle['category']) || 'City',
        price: normalizeVehiclePrice(v.price),
        rangeKm: v.rangeKm,
        topSpeed: v.topSpeed,
        chargeTime: v.chargeTime,
        battery: v.battery,
        licenseType: v.licenseType,
        motorPower: v.motorPower,
        dimensions: v.dimensions ?? undefined,
        chargePower: v.chargePower ?? undefined,
        capacityDetails: v.capacityDetails ?? undefined,
        rimSize: v.rimSize ?? undefined,
        images: JSON.parse(v.images || '[]'),
        colors: JSON.parse(v.colors || '[]'),
        features: JSON.parse(v.features || '[]'),
        stockStatus: (v.stockStatus as Vehicle['stockStatus']) || 'STOKTA',
        isPublished: v.isPublished,
        showOnHomepage: v.showOnHomepage,
      }));
      cacheStore.vehicles = { data: formatted, expiresAt: now + TTL_MS };
      return formatted;
    }
  } catch (error) {
    console.warn('Server vehicles cache fallback:', error);
  }

  return getVehiclesStore().map((v) => ({
    ...v,
    price: normalizeVehiclePrice(v.price),
  }));
}

export async function getCachedServerGallery(): Promise<GallerySlideItem[]> {
  const now = Date.now();
  if (cacheStore.gallery && cacheStore.gallery.expiresAt > now) {
    return cacheStore.gallery.data;
  }

  try {
    const slides = await prisma.gallerySlide.findMany({
      orderBy: { order: 'asc' },
    });
    if (slides && slides.length > 0) {
      const formatted: GallerySlideItem[] = slides.map((s) => ({
        id: s.id,
        vehicleId: s.vehicleId ?? undefined,
        title: s.title,
        subtitle: s.subtitle ?? undefined,
        description: s.description ?? undefined,
        tagText: s.tagText ?? undefined,
        imageUrl: s.imageUrl,
        order: s.order,
        isPublished: s.isPublished,
      }));
      cacheStore.gallery = { data: formatted, expiresAt: now + TTL_MS };
      return formatted;
    }
  } catch (error) {
    console.warn('Server gallery cache fallback:', error);
  }

  return getGallerySlidesStore();
}

export async function getCachedHomeCustomBlocks(): Promise<any[]> {
  const now = Date.now();
  if (cacheStore.homeBlocks && cacheStore.homeBlocks.expiresAt > now) {
    return cacheStore.homeBlocks.data;
  }

  try {
    const customPage = await prisma.customPage.findFirst({
      where: {
        isPublished: true,
        OR: [{ path: '/' }, { slug: 'ana-sayfa' }],
      },
    });
    if (customPage?.content) {
      const parsed = JSON.parse(customPage.content);
      if (Array.isArray(parsed)) {
        cacheStore.homeBlocks = { data: parsed, expiresAt: now + TTL_MS };
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Server home custom blocks cache fallback:', error);
  }

  cacheStore.homeBlocks = { data: [], expiresAt: now + TTL_MS };
  return [];
}
