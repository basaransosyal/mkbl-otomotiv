import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEFAULT_SITE_SETTINGS, getSiteSettingsStore } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const dbSettings = await prisma.siteSettings.findFirst().catch(() => null);
    const store = getSiteSettingsStore();

    const electricityRate =
      dbSettings?.defaultElectricityRate ??
      store.defaultElectricityRate ??
      DEFAULT_SITE_SETTINGS.defaultElectricityRate ??
      3.25;
    const gasolinePrice =
      dbSettings?.defaultGasPrice ??
      store.defaultGasPrice ??
      DEFAULT_SITE_SETTINGS.defaultGasPrice ??
      44.5;

    return NextResponse.json({
      electricityRate,
      gasolinePrice,
      isLive: false,
      collectApiFlow: 'OFF',
      epiasFlow: 'OFF',
      lastUpdated: new Date().toLocaleDateString('tr-TR'),
      sourceName: 'Varsayılan Sabit Tarife',
    });
  } catch (error) {
    console.error('Fetch fuel rates API error:', error);
    return NextResponse.json(
      {
        electricityRate: 3.25,
        gasolinePrice: 44.5,
        isLive: false,
        lastUpdated: new Date().toLocaleDateString('tr-TR'),
        sourceName: 'Varsayılan Birim Fiyat',
      },
      { status: 200 }
    );
  }
}
