'use client';

import React, { useEffect, useState } from 'react';
import Script from 'next/script';
import { ISiteSettings } from '@/lib/settings';
import { getClientSettings } from '@/lib/clientCache';

interface ConsentState {
  analytics: boolean;
  marketing: boolean;
}

const readCookieConsent = (): ConsentState => {
  try {
    const raw = localStorage.getItem('mkbl_cookie_consent');
    if (!raw) return { analytics: false, marketing: false };
    const parsed = JSON.parse(raw);
    return {
      analytics: Boolean(parsed?.preferences?.analytics),
      marketing: Boolean(parsed?.preferences?.marketing),
    };
  } catch {
    return { analytics: false, marketing: false };
  }
};

export default function TrackingScripts() {
  const [settings, setSettings] = useState<ISiteSettings | null>(null);
  const [consent, setConsent] = useState<ConsentState>({ analytics: false, marketing: false });

  useEffect(() => {
    setConsent(readCookieConsent());

    const syncConsent = () => setConsent(readCookieConsent());
    window.addEventListener('cookieConsentUpdated', syncConsent);
    window.addEventListener('storage', syncConsent);

    getClientSettings().then((data) => {
      if (data) {
        setSettings(data);
      }
    });

    return () => {
      window.removeEventListener('cookieConsentUpdated', syncConsent);
      window.removeEventListener('storage', syncConsent);
    };
  }, []);

  if (!settings) return null;

  const {
    googleTagManagerId,
    googleAdsId,
    metaPixelId,
    customHeadScripts,
    customBodyScripts,
  } = settings;

  const allowAnalytics = consent.analytics;
  const allowMarketing = consent.marketing;

  if (!allowAnalytics && !allowMarketing) {
    return null;
  }

  return (
    <>
      {/* GOOGLE TAG MANAGER (GTM) - Requires Analytics Consent */}
      {allowAnalytics && googleTagManagerId && (
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${googleTagManagerId.trim()}');
            `,
          }}
        />
      )}

      {/* GOOGLE ADS (GTAG) - Requires Marketing Consent */}
      {allowMarketing && googleAdsId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${googleAdsId.trim()}`}
            strategy="afterInteractive"
          />
          <Script
            id="google-ads-script"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${googleAdsId.trim()}');
              `,
            }}
          />
        </>
      )}

      {/* META PIXEL (FACEBOOK PIXEL) - Requires Marketing Consent */}
      {allowMarketing && metaPixelId && (
        <Script
          id="meta-pixel-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${metaPixelId.trim()}');
              fbq('track', 'PageView');
            `,
          }}
        />
      )}

      {/* CUSTOM HEAD SCRIPTS - Requires Analytics or Marketing Consent */}
      {(allowAnalytics || allowMarketing) && customHeadScripts && (
        <Script
          id="custom-head-scripts"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: customHeadScripts }}
        />
      )}

      {/* CUSTOM BODY SCRIPTS - Requires Analytics or Marketing Consent */}
      {(allowAnalytics || allowMarketing) && customBodyScripts && (
        <Script
          id="custom-body-scripts"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{ __html: customBodyScripts }}
        />
      )}
    </>
  );
}
