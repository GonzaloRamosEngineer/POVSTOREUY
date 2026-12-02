import React from 'react';
import type { Metadata, Viewport } from 'next';
import '../styles/index.css';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import WhatsAppButton from '@/components/common/WhatsAppButton';
import MetaPixel from '@/components/analytics/MetaPixel';
import { CampaignProvider } from '@/components/campaign/CampaignProvider';
import { getHeroConfig } from '@/lib/hero/getHeroConfig';
import { isCampaignActive } from '@/lib/hero/heroConfig';

// <-- AGREGAMOS LA IMPORTACIÓN DEL TOASTER AQUÍ -->
import { Toaster } from 'react-hot-toast';

export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://povstore.uy'),
  title: 'POV Store Uruguay',
  description: 'Cámaras POV mini 4K profesionales.',
  icons: {
    icon: '/icon.png',
    shortcut: '/favicon.ico',
    apple: '/icon.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'POV Store Uruguay',
    locale: 'es_UY',
    url: 'https://povstore.uy',
    title: 'POV Store Uruguay',
    description: 'Cámaras POV mini 4K profesionales.',
    images: [{ url: '/icon.png', width: 512, height: 512, alt: 'POV Store Uruguay' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'POV Store Uruguay',
    description: 'Cámaras POV mini 4K profesionales.',
    images: ['/icon.png'],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const heroConfig = await getHeroConfig();
  const hasMarquee = Boolean(
    heroConfig.marquee?.enabled && heroConfig.marquee.messages.length > 0
  );
  const activeCampaignId = isCampaignActive(heroConfig.campaign)
    ? heroConfig.campaign.preset
    : 'default';

  return (
    <html lang="es" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        data-campaign={activeCampaignId}
        className="bg-[#F9F9F9] text-gray-900 min-h-screen flex flex-col font-sans overflow-x-clip"
      >
        <CampaignProvider campaign={heroConfig.campaign}>
          <MetaPixel />
          <Header marqueeConfig={heroConfig.marquee} />
          
          <main className={`flex-grow ${hasMarquee ? 'pt-[102px]' : 'pt-16'}`}>
              {children}
          </main>

          <Footer />
          
          {/* <-- AGREGAMOS EL COMPONENTE TOASTER AQUÍ --> */}
          <Toaster position="bottom-right" />
          
          <WhatsAppButton />
        </CampaignProvider>
      </body>
    </html>
  );
}