import type { Metadata } from 'next';
import { getHeroConfig } from '@/lib/hero/getHeroConfig';
import { getActiveCampaignPreset, isCampaignActive } from '@/lib/hero/heroConfig';
import OfertasInteractive from './OfertasInteractive';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const heroConfig = await getHeroConfig();
  const campaign = heroConfig.campaign;
  const active = isCampaignActive(campaign);
  const preset = getActiveCampaignPreset(campaign);

  const title = active
    ? `${campaign.pageTitle || preset.defaultTitle} · POV Store Uruguay`
    : 'Ofertas y Descuentos · POV Store Uruguay';
  const description = active
    ? campaign.pageSubtitle || preset.defaultSubtitle
    : 'Descubrí kits y accesorios SJCAM con descuento real y envío gratis en Uruguay.';

  return { title, description };
}

export default async function OfertasPage() {
  const heroConfig = await getHeroConfig();
  return <OfertasInteractive campaign={heroConfig.campaign} />;
}
