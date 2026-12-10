'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';
import CookieConsentBanner from './CookieConsentBanner';
import WhatsAppWidget from './WhatsAppWidget';
import MaintenanceScreen from './MaintenanceScreen';
import { ISiteSettings, DEFAULT_SITE_SETTINGS } from '@/lib/settings';
import { primeClientSettingsCache } from '@/lib/clientCache';

interface PublicShellProps {
  children: React.ReactNode;
  initialSettings?: ISiteSettings | null;
}

export default function PublicShell({ children, initialSettings }: PublicShellProps) {
  const pathname = usePathname() || '';
  const isAdminRoute = pathname.startsWith('/admin');

  if (initialSettings) {
    primeClientSettingsCache(initialSettings);
  }

  const activeSettings = initialSettings || DEFAULT_SITE_SETTINGS;
  if ((activeSettings as any).isMaintenanceMode && !isAdminRoute) {
    return <MaintenanceScreen settings={activeSettings} />;
  }

  return (
    <div className="flex min-h-screen flex-col justify-between">
      {!isAdminRoute && <Navbar />}
      <main className="flex-grow">{children}</main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CookieConsentBanner />}
      {!isAdminRoute && <WhatsAppWidget />}
    </div>
  );
}
