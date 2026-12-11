import React from 'react';
import {
  getCachedServerVehicles,
  getCachedServerSettings,
  getCachedHomeCustomBlocks,
  getCachedServerGallery,
} from '@/lib/serverCache';
import HomeClient from '@/components/HomeClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HomePage() {
  const [initialVehicles, initialSettings, customBlocks, allGallerySlides] = await Promise.all([
    getCachedServerVehicles(),
    getCachedServerSettings(),
    getCachedHomeCustomBlocks(),
    getCachedServerGallery(),
  ]);

  const initialGallerySlides = allGallerySlides.filter((s) => s.isPublished !== false);

  return (
    <HomeClient
      initialVehicles={initialVehicles}
      initialSettings={initialSettings}
      customBlocks={customBlocks}
      initialGallerySlides={initialGallerySlides}
    />
  );
}
