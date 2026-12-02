import { adminHeroMessages } from '@/messages/adminHeroMessages';

export type HeroMediaType = 'video' | 'image';
export type HeroMediaFit = 'cover' | 'contain';
export type HeroMediaPosition = 'center' | 'top' | 'bottom';
export type MarqueeTheme = 'dark-red' | 'dark-gold' | 'brand-red';

export interface HeroMarqueeMessage {
  emoji: string;
  text: string;
}

export interface HeroMarqueeConfig {
  enabled: boolean;
  messages: HeroMarqueeMessage[];
  theme: MarqueeTheme;
  speedSeconds: number;
  itemGapPx: number;
}

export interface ShowcaseVideoItem {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  sourceUrl: string;
  posterUrl?: string;
}

export interface HomeShowcaseConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  items: ShowcaseVideoItem[];
}

export type ActivityCardColor =
  | 'charcoal'
  | 'red'
  | 'forest'
  | 'ocean'
  | 'amber'
  | 'slate';

export interface ActivityCardItem {
  id: string;
  label: string;
  imageUrl: string;
  color: ActivityCardColor;
  href: string;
}

export interface HomeActivitiesConfig {
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: ActivityCardItem[];
}

export type CampaignPresetId = 'default' | 'black-friday' | 'navidad' | 'cyber' | 'verano';

export interface HomeCampaignConfig {
  preset: CampaignPresetId;
  badgeText: string;
  pageTitle: string;
  pageSubtitle: string;
  showHeaderBadge: boolean;
  showProductSeal: boolean;
  showNavLink: boolean;
  endsAt?: string;
  showLowStockBadge?: boolean;
  lowStockThreshold?: number;
}

export const VALID_CAMPAIGN_PRESETS: CampaignPresetId[] = [
  'default',
  'black-friday',
  'navidad',
  'cyber',
  'verano',
];

export interface CampaignPresetMeta {
  id: CampaignPresetId;
  name: string;
  description: string;
  defaultBadge: string;
  defaultTitle: string;
  defaultSubtitle: string;
  suggestedMarqueeTheme: MarqueeTheme;
  swatches: [string, string];
  ctaClass: string;
  badgeClass: string;
  sealBg: string;
  sealBorder: string;
  sealText: string;
  footerBorderClass: string;
  navLinkClass: string;
  accentHex: string;
  accentTextClass: string;
  accentBgClass: string;
  accentSelectedCardClass: string;
}

export const CAMPAIGN_PRESETS: Record<CampaignPresetId, CampaignPresetMeta> = {
  default: {
    id: 'default',
    name: 'Base POV (Normal)',
    description: 'Identidad original de POV Store en negro y rojo.',
    defaultBadge: '',
    defaultTitle: 'Ofertas POV Store',
    defaultSubtitle: 'Kits y accesorios con descuento real en Uruguay.',
    suggestedMarqueeTheme: 'dark-red',
    swatches: ['#0B0C10', '#DC2626'],
    ctaClass: 'bg-red-600 hover:bg-red-700 text-white shadow-red-600/20',
    badgeClass: 'bg-red-600 text-white',
    sealBg: '#111318',
    sealBorder: '#DC2626',
    sealText: '#FFFFFF',
    footerBorderClass: 'border-neutral-800',
    navLinkClass: 'text-red-400 hover:text-red-300',
    accentHex: '#DC2626',
    accentTextClass: 'text-red-600',
    accentBgClass: 'bg-red-600',
    accentSelectedCardClass: 'border-red-600 ring-2 ring-red-600/15',
  },
  'black-friday': {
    id: 'black-friday',
    name: 'Black Friday / Weekend',
    description: 'Negro carbón + dorado premium para Black Friday o Black Weekend.',
    defaultBadge: 'BLACK FRIDAY',
    defaultTitle: 'Black Friday POV',
    defaultSubtitle: 'Descuentos exclusivos en kits y accesorios por tiempo limitado.',
    suggestedMarqueeTheme: 'dark-gold',
    swatches: ['#0B0C10', '#F5B82E'],
    ctaClass: 'bg-[#F5B82E] hover:bg-[#E0A31B] text-neutral-950 shadow-amber-500/25',
    badgeClass:
      'bg-neutral-950 text-[#F5B82E] border border-[#F5B82E]/80 shadow-[0_0_12px_rgba(245,184,46,0.25)]',
    sealBg: '#0B0C10',
    sealBorder: '#F5B82E',
    sealText: '#F5B82E',
    footerBorderClass: 'border-[#F5B82E]/50',
    navLinkClass: 'text-[#F5B82E] hover:text-amber-300',
    accentHex: '#F5B82E',
    accentTextClass: 'text-amber-600',
    accentBgClass: 'bg-[#F5B82E]',
    accentSelectedCardClass: 'border-[#F5B82E] ring-2 ring-[#F5B82E]/25',
  },
  navidad: {
    id: 'navidad',
    name: 'Navidad / Fiestas',
    description: 'Rojo festivo + dorado cálido ideal para regalos de fin de año.',
    defaultBadge: 'NAVIDAD',
    defaultTitle: 'Especial Navidad POV',
    defaultSubtitle: 'Regalá recuerdos en primera persona con envío gratis a todo el país.',
    suggestedMarqueeTheme: 'brand-red',
    swatches: ['#B91C1C', '#F5B82E'],
    ctaClass: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-red-700/25',
    badgeClass:
      'bg-[#B91C1C] text-[#FDE68A] border border-[#F5B82E]/80 shadow-sm',
    sealBg: '#B91C1C',
    sealBorder: '#F5B82E',
    sealText: '#FEF3C7',
    footerBorderClass: 'border-[#F5B82E]/40',
    navLinkClass: 'text-[#FDE68A] hover:text-white',
    accentHex: '#B91C1C',
    accentTextClass: 'text-[#B91C1C]',
    accentBgClass: 'bg-[#B91C1C]',
    accentSelectedCardClass: 'border-[#B91C1C] ring-2 ring-[#F5B82E]/35',
  },
  cyber: {
    id: 'cyber',
    name: 'Cyber Lunes / Hot Sale',
    description: 'Negro profundo + azul eléctrico para eventos digitales.',
    defaultBadge: 'CYBER LUNES',
    defaultTitle: 'Cyber Lunes POV',
    defaultSubtitle: 'Precios especiales online con cuotas sin interés y despacho en 24 h.',
    suggestedMarqueeTheme: 'dark-red',
    swatches: ['#0B0C10', '#0EA5E9'],
    ctaClass: 'bg-sky-500 hover:bg-sky-600 text-neutral-950 shadow-sky-500/25',
    badgeClass:
      'bg-neutral-950 text-sky-400 border border-sky-400/70 shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    sealBg: '#0B0C10',
    sealBorder: '#38BDF8',
    sealText: '#38BDF8',
    footerBorderClass: 'border-sky-500/40',
    navLinkClass: 'text-sky-400 hover:text-sky-300',
    accentHex: '#0EA5E9',
    accentTextClass: 'text-sky-600',
    accentBgClass: 'bg-sky-500',
    accentSelectedCardClass: 'border-sky-500 ring-2 ring-sky-500/20',
  },
  verano: {
    id: 'verano',
    name: 'Verano / Aventura',
    description: 'Naranja solar + carbón para temporada de playa, ruta y outdoor.',
    defaultBadge: 'VERANO POV',
    defaultTitle: 'Especial Verano POV',
    defaultSubtitle: 'Equipate para la ruta, la playa y el agua con kits listos para grabar.',
    suggestedMarqueeTheme: 'dark-gold',
    swatches: ['#18181B', '#F97316'],
    ctaClass: 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/25',
    badgeClass:
      'bg-orange-500 text-white border border-orange-300/60 shadow-sm',
    sealBg: '#EA580C',
    sealBorder: '#FED7AA',
    sealText: '#FFFFFF',
    footerBorderClass: 'border-orange-500/40',
    navLinkClass: 'text-orange-400 hover:text-orange-300',
    accentHex: '#F97316',
    accentTextClass: 'text-orange-600',
    accentBgClass: 'bg-orange-500',
    accentSelectedCardClass: 'border-orange-500 ring-2 ring-orange-500/20',
  },
};

export const DEFAULT_CAMPAIGN_CONFIG: HomeCampaignConfig = {
  preset: 'default',
  badgeText: '',
  pageTitle: CAMPAIGN_PRESETS.default.defaultTitle,
  pageSubtitle: CAMPAIGN_PRESETS.default.defaultSubtitle,
  showHeaderBadge: true,
  showProductSeal: true,
  showNavLink: true,
  showLowStockBadge: true,
  lowStockThreshold: 5,
};

export function isCampaignActive(campaign?: HomeCampaignConfig | null): boolean {
  if (!campaign || campaign.preset === 'default') return false;
  if (campaign.endsAt && /^\d{4}-\d{2}-\d{2}$/.test(campaign.endsAt)) {
    // Válida hasta el final del día indicado (23:59:59 hora Uruguay)
    const endMs = Date.parse(`${campaign.endsAt}T23:59:59-03:00`);
    if (Number.isFinite(endMs) && Date.now() > endMs) {
      return false;
    }
  }
  return true;
}

export function getActiveCampaignPreset(
  campaign?: HomeCampaignConfig | null
): CampaignPresetMeta {
  if (!isCampaignActive(campaign)) return CAMPAIGN_PRESETS.default;
  return CAMPAIGN_PRESETS[campaign!.preset] || CAMPAIGN_PRESETS.default;
}

export interface HeroSlide {
  id: string;
  mediaType: HeroMediaType;
  mediaUrl: string;
  mobileMediaUrl?: string;
  mediaFit?: HeroMediaFit;
  mediaPosition?: HeroMediaPosition;
  showTextOverlay: boolean;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  overlayOpacity: number;
}

export interface HeroConfig {
  mediaType: HeroMediaType;
  mediaUrl: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  overlayOpacity: number;
  slides: HeroSlide[];
  marquee: HeroMarqueeConfig;
  showcase: HomeShowcaseConfig;
  activities: HomeActivitiesConfig;
  campaign: HomeCampaignConfig;
}

export const MAX_HERO_SLIDES = 5;
export const MAX_SHOWCASE_ITEMS = 6;
export const MAX_ACTIVITY_ITEMS = 6;

export const VALID_ACTIVITY_COLORS: ActivityCardColor[] = [
  'charcoal',
  'red',
  'forest',
  'ocean',
  'amber',
  'slate',
];

export const DEFAULT_ACTIVITIES_CONFIG: HomeActivitiesConfig = {
  enabled: true,
  eyebrow: 'Comprá por actividad',
  title: '¿Qué vas a grabar hoy?',
  subtitle: 'Elegí tu disciplina y te llevamos directo al kit ideal.',
  items: [
    {
      id: 'moto-bici',
      label: 'Moto y Bici',
      imageUrl: '',
      color: 'charcoal',
      href: '/products/sjcam-c200',
    },
    {
      id: 'trekking-aventura',
      label: 'Trekking y Aventura',
      imageUrl: '',
      color: 'forest',
      href: '/products/sjcam-c200',
    },
    {
      id: 'mascotas',
      label: 'Mascotas',
      imageUrl: '',
      color: 'amber',
      href: '/products/sjcam-c100plus',
    },
    {
      id: 'running-vlogs',
      label: 'Running y Vlogs',
      imageUrl: '',
      color: 'ocean',
      href: '/products/sjcam-c100plus',
    },
  ],
};

export const DEFAULT_SHOWCASE_CONFIG: HomeShowcaseConfig = {
  enabled: true,
  title: 'Mirá cómo graba',
  subtitle: 'Sin editar ni filtrar, tal cual sale de la cámara.',
  items: [
    {
      id: 'moto',
      title: 'En moto',
      subtitle: 'Rambla de Montevideo, collar al pecho',
      duration: '0:15',
      sourceUrl: '',
    },
    {
      id: 'bici',
      title: 'En bici',
      subtitle: 'Sendero de tierra, soporte de manubrio',
      duration: '0:12',
      sourceUrl: '',
    },
    {
      id: 'vlog',
      title: 'Vlog',
      subtitle: 'Interior con poca luz, en trípode',
      duration: '0:20',
      sourceUrl: '',
    },
  ],
};

export type ParsedVideoSource =
  | { kind: 'instagram'; embedUrl: string; originalUrl: string }
  | { kind: 'youtube'; embedUrl: string; thumbnailUrl: string; originalUrl: string }
  | { kind: 'video'; url: string }
  | { kind: 'empty' };

export function parseVideoSource(rawUrl: string): ParsedVideoSource {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'empty' };

  // Instagram Reel / Post / TV
  const igMatch = url.match(
    /^https?:\/\/(?:www\.)?instagram\.com\/(?:[^/]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i
  );
  if (igMatch) {
    const type = igMatch[1].toLowerCase() === 'reels' ? 'reel' : igMatch[1].toLowerCase();
    const code = igMatch[2];
    return {
      kind: 'instagram',
      embedUrl: `https://www.instagram.com/${type}/${code}/embed/`,
      originalUrl: url,
    };
  }

  // YouTube Shorts / Watch / youtu.be
  const ytMatch = url.match(
    /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      originalUrl: url,
    };
  }

  if (url.startsWith('/') || /^https?:\/\//i.test(url)) {
    return { kind: 'video', url };
  }

  return { kind: 'empty' };
}

export const DEFAULT_MARQUEE_CONFIG: HeroMarqueeConfig = {
  enabled: true,
  theme: 'dark-red',
  speedSeconds: 26,
  itemGapPx: 40,
  messages: [
    { emoji: '🚚', text: 'Envío gratis a todo Uruguay · Despacho en 24 h' },
    { emoji: '💳', text: 'Hasta 12 cuotas sin interés con Mercado Pago' },
    { emoji: '💸', text: '5% OFF exclusivo por transferencia en tu primera compra' },
    { emoji: '💬', text: 'Atención por WhatsApp 24/7' },
  ],
};

export interface HeroTrustItem {
  id: 'shipping' | 'mercadopago' | 'transfer' | 'whatsapp';
  title: string;
  subtitle: string;
}

export const HERO_TRUST_ITEMS: HeroTrustItem[] = [
  {
    id: 'shipping',
    title: 'Envío gratis',
    subtitle: 'Recibila en tu casa sin costo de envío',
  },
  {
    id: 'mercadopago',
    title: 'Hasta 12 cuotas sin interés',
    subtitle: 'Disfrutalo hoy, pagalo en cuotas',
  },
  {
    id: 'transfer',
    title: 'Ahorrá por transferencia',
    subtitle: 'Más aventura por menos',
  },
  {
    id: 'whatsapp',
    title: 'Atención por WhatsApp',
    subtitle: 'Te ayudamos a elegir tu cámara ideal',
  },
];

export const HOME_HERO_SETTING_KEY = 'home_hero';

export const DEFAULT_HERO_SLIDE: HeroSlide = {
  id: 'slide-1',
  mediaType: 'video',
  mediaUrl:
    'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/BannerVideo.mp4',
  showTextOverlay: true,
  title: 'GRABÁ TU VIDA EN POV',
  subtitle: 'Cámaras y kits para capturar cada momento',
  ctaLabel: 'ENCONTRÁ TU KIT IDEAL',
  ctaHref: '#packs-section',
  overlayOpacity: 0.65,
};

export const DEFAULT_HERO_CONFIG: HeroConfig = {
  mediaType: DEFAULT_HERO_SLIDE.mediaType,
  mediaUrl: DEFAULT_HERO_SLIDE.mediaUrl,
  title: DEFAULT_HERO_SLIDE.title,
  subtitle: DEFAULT_HERO_SLIDE.subtitle,
  ctaLabel: DEFAULT_HERO_SLIDE.ctaLabel,
  overlayOpacity: DEFAULT_HERO_SLIDE.overlayOpacity,
  slides: [DEFAULT_HERO_SLIDE],
  marquee: DEFAULT_MARQUEE_CONFIG,
  showcase: DEFAULT_SHOWCASE_CONFIG,
  activities: DEFAULT_ACTIVITIES_CONFIG,
  campaign: DEFAULT_CAMPAIGN_CONFIG,
};

export const MIN_OVERLAY_OPACITY = 0.1;
export const MAX_OVERLAY_OPACITY = 0.85;
export const MIN_MARQUEE_SPEED = 14;
export const MAX_MARQUEE_SPEED = 45;
export const MIN_MARQUEE_GAP = 16;
export const MAX_MARQUEE_GAP = 96;
export const MAX_MARQUEE_MESSAGES = 6;

const VALID_MARQUEE_THEMES: MarqueeTheme[] = ['dark-red', 'dark-gold', 'brand-red'];

function cloneDefaultMessages(): HeroMarqueeMessage[] {
  return DEFAULT_MARQUEE_CONFIG.messages.map((m) => ({ ...m }));
}

function normalizeMarqueeConfig(raw: unknown): HeroMarqueeConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_MARQUEE_CONFIG,
      messages: cloneDefaultMessages(),
    };
  }
  const obj = raw as Record<string, unknown>;
  const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_MARQUEE_CONFIG.enabled;
  const theme: MarqueeTheme = VALID_MARQUEE_THEMES.includes(obj.theme as MarqueeTheme)
    ? (obj.theme as MarqueeTheme)
    : DEFAULT_MARQUEE_CONFIG.theme;

  const rawSpeed = Number(obj.speedSeconds);
  const speedSeconds = Number.isFinite(rawSpeed)
    ? Math.round(Math.min(MAX_MARQUEE_SPEED, Math.max(MIN_MARQUEE_SPEED, rawSpeed)))
    : DEFAULT_MARQUEE_CONFIG.speedSeconds;

  const legacyEmoji =
    typeof obj.separatorEmoji === 'string' ? obj.separatorEmoji.trim().slice(0, 8) : '✨';

  const rawGap = Number(obj.itemGapPx);
  const itemGapPx = Number.isFinite(rawGap)
    ? Math.round(Math.min(MAX_MARQUEE_GAP, Math.max(MIN_MARQUEE_GAP, rawGap)))
    : DEFAULT_MARQUEE_CONFIG.itemGapPx;

  const messages: HeroMarqueeMessage[] = Array.isArray(obj.messages)
    ? obj.messages
        .map((m): HeroMarqueeMessage | null => {
          if (typeof m === 'string') {
            const text = m.trim().slice(0, 110);
            return text ? { emoji: legacyEmoji, text } : null;
          }
          if (m && typeof m === 'object') {
            const rec = m as Record<string, unknown>;
            const text = typeof rec.text === 'string' ? rec.text.trim().slice(0, 110) : '';
            if (!text) return null;
            const emoji = typeof rec.emoji === 'string' ? rec.emoji.trim().slice(0, 8) : '';
            return { emoji, text };
          }
          return null;
        })
        .filter((m): m is HeroMarqueeMessage => m !== null)
        .slice(0, MAX_MARQUEE_MESSAGES)
    : cloneDefaultMessages();

  return {
    enabled,
    theme,
    speedSeconds,
    itemGapPx,
    messages: messages.length > 0 ? messages : cloneDefaultMessages(),
  };
}

function isValidMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function clampOverlay(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_HERO_CONFIG.overlayOpacity;
  const clamped = Math.min(MAX_OVERLAY_OPACITY, Math.max(MIN_OVERLAY_OPACITY, n));
  return Math.round(clamped * 100) / 100;
}

function cloneDefaultShowcaseItems(): ShowcaseVideoItem[] {
  return DEFAULT_SHOWCASE_CONFIG.items.map((item) => ({ ...item }));
}

function normalizeShowcaseConfig(raw: unknown): HomeShowcaseConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SHOWCASE_CONFIG,
      items: cloneDefaultShowcaseItems(),
    };
  }
  const obj = raw as Record<string, unknown>;
  const enabled =
    typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_SHOWCASE_CONFIG.enabled;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 80)
      : DEFAULT_SHOWCASE_CONFIG.title;
  const subtitle =
    typeof obj.subtitle === 'string' && obj.subtitle.trim()
      ? obj.subtitle.trim().slice(0, 160)
      : DEFAULT_SHOWCASE_CONFIG.subtitle;

  const items: ShowcaseVideoItem[] = Array.isArray(obj.items)
    ? obj.items
        .map((it, idx): ShowcaseVideoItem | null => {
          if (!it || typeof it !== 'object') return null;
          const rec = it as Record<string, unknown>;
          const itemTitle =
            typeof rec.title === 'string' ? rec.title.trim().slice(0, 60) : '';
          if (!itemTitle) return null;
          const itemSubtitle =
            typeof rec.subtitle === 'string' ? rec.subtitle.trim().slice(0, 120) : '';
          const duration =
            typeof rec.duration === 'string' ? rec.duration.trim().slice(0, 10) : '';
          const sourceUrl =
            typeof rec.sourceUrl === 'string' &&
            (rec.sourceUrl.trim() === '' || isValidMediaUrl(rec.sourceUrl))
              ? rec.sourceUrl.trim()
              : '';
          const posterUrl =
            typeof rec.posterUrl === 'string' && isValidMediaUrl(rec.posterUrl)
              ? rec.posterUrl.trim()
              : undefined;
          const id =
            typeof rec.id === 'string' && rec.id.trim()
              ? rec.id.trim().slice(0, 40)
              : `clip-${idx + 1}`;
          return {
            id,
            title: itemTitle,
            subtitle: itemSubtitle,
            duration,
            sourceUrl,
            ...(posterUrl ? { posterUrl } : {}),
          };
        })
        .filter((it): it is ShowcaseVideoItem => it !== null)
        .slice(0, MAX_SHOWCASE_ITEMS)
    : cloneDefaultShowcaseItems();

  return {
    enabled,
    title,
    subtitle,
    items: items.length > 0 ? items : cloneDefaultShowcaseItems(),
  };
}

function cloneDefaultActivityItems(): ActivityCardItem[] {
  return DEFAULT_ACTIVITIES_CONFIG.items.map((item) => ({ ...item }));
}

function normalizeActivitiesConfig(raw: unknown): HomeActivitiesConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_ACTIVITIES_CONFIG,
      items: cloneDefaultActivityItems(),
    };
  }
  const obj = raw as Record<string, unknown>;
  const enabled =
    typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_ACTIVITIES_CONFIG.enabled;
  const eyebrow =
    typeof obj.eyebrow === 'string' && obj.eyebrow.trim()
      ? obj.eyebrow.trim().slice(0, 60)
      : DEFAULT_ACTIVITIES_CONFIG.eyebrow;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 80)
      : DEFAULT_ACTIVITIES_CONFIG.title;
  const subtitle =
    typeof obj.subtitle === 'string'
      ? obj.subtitle.trim().slice(0, 160)
      : DEFAULT_ACTIVITIES_CONFIG.subtitle;

  const items: ActivityCardItem[] = Array.isArray(obj.items)
    ? obj.items
        .map((it, idx): ActivityCardItem | null => {
          if (!it || typeof it !== 'object') return null;
          const rec = it as Record<string, unknown>;
          const label =
            typeof rec.label === 'string' ? rec.label.trim().slice(0, 40) : '';
          if (!label) return null;
          const imageUrl =
            typeof rec.imageUrl === 'string' &&
            (rec.imageUrl.trim() === '' || isValidMediaUrl(rec.imageUrl))
              ? rec.imageUrl.trim()
              : '';
          const color: ActivityCardColor = VALID_ACTIVITY_COLORS.includes(
            rec.color as ActivityCardColor
          )
            ? (rec.color as ActivityCardColor)
            : 'charcoal';
          const href = normalizeSlideHref(rec.href);
          const id =
            typeof rec.id === 'string' && rec.id.trim()
              ? rec.id.trim().slice(0, 40)
              : `activity-${idx + 1}`;
          return { id, label, imageUrl, color, href };
        })
        .filter((it): it is ActivityCardItem => it !== null)
        .slice(0, MAX_ACTIVITY_ITEMS)
    : cloneDefaultActivityItems();

  return {
    enabled,
    eyebrow,
    title,
    subtitle,
    items: items.length > 0 ? items : cloneDefaultActivityItems(),
  };
}

function normalizeCampaignConfig(raw: unknown): HomeCampaignConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CAMPAIGN_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const preset: CampaignPresetId = VALID_CAMPAIGN_PRESETS.includes(
    obj.preset as CampaignPresetId
  )
    ? (obj.preset as CampaignPresetId)
    : 'default';
  const meta = CAMPAIGN_PRESETS[preset];

  const badgeText =
    typeof obj.badgeText === 'string' && obj.badgeText.trim()
      ? obj.badgeText.trim().slice(0, 24)
      : meta.defaultBadge;

  const pageTitle =
    typeof obj.pageTitle === 'string' && obj.pageTitle.trim()
      ? obj.pageTitle.trim().slice(0, 60)
      : meta.defaultTitle;

  const pageSubtitle =
    typeof obj.pageSubtitle === 'string' && obj.pageSubtitle.trim()
      ? obj.pageSubtitle.trim().slice(0, 160)
      : meta.defaultSubtitle;

  const showHeaderBadge =
    typeof obj.showHeaderBadge === 'boolean' ? obj.showHeaderBadge : true;
  const showProductSeal =
    typeof obj.showProductSeal === 'boolean' ? obj.showProductSeal : true;
  const showNavLink =
    typeof obj.showNavLink === 'boolean' ? obj.showNavLink : true;

  const endsAt =
    typeof obj.endsAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.endsAt.trim())
      ? obj.endsAt.trim()
      : undefined;

  const showLowStockBadge =
    typeof obj.showLowStockBadge === 'boolean' ? obj.showLowStockBadge : true;

  const rawThreshold = Number(obj.lowStockThreshold);
  const lowStockThreshold = Number.isFinite(rawThreshold)
    ? Math.round(Math.min(20, Math.max(1, rawThreshold)))
    : 5;

  return {
    preset,
    badgeText,
    pageTitle,
    pageSubtitle,
    showHeaderBadge,
    showProductSeal,
    showNavLink,
    ...(endsAt ? { endsAt } : {}),
    showLowStockBadge,
    lowStockThreshold,
  };
}

function normalizeSlideHref(raw: unknown): string {
  if (typeof raw !== 'string') return '#packs-section';
  const trimmed = raw.trim();
  if (!trimmed) return '#packs-section';
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed.slice(0, 200);
  if (isValidMediaUrl(trimmed)) return trimmed.slice(0, 300);
  return '#packs-section';
}

function normalizeHeroSlides(
  rawSlides: unknown,
  fallbackPrimary: HeroSlide
): HeroSlide[] {
  if (!Array.isArray(rawSlides) || rawSlides.length === 0) {
    return [{ ...fallbackPrimary }];
  }

  const normalized = rawSlides
    .map((item, idx): HeroSlide | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const mediaUrl =
        typeof obj.mediaUrl === 'string' && isValidMediaUrl(obj.mediaUrl)
          ? obj.mediaUrl.trim()
          : '';
      if (!mediaUrl) return null;

      const mediaType: HeroMediaType =
        obj.mediaType === 'image' || obj.mediaType === 'video' ? obj.mediaType : 'image';

      const mobileMediaUrl =
        typeof obj.mobileMediaUrl === 'string' && isValidMediaUrl(obj.mobileMediaUrl)
          ? obj.mobileMediaUrl.trim()
          : undefined;

      const mediaFit: HeroMediaFit =
        obj.mediaFit === 'contain' || obj.mediaFit === 'cover' ? obj.mediaFit : 'cover';

      const mediaPosition: HeroMediaPosition =
        obj.mediaPosition === 'top' ||
        obj.mediaPosition === 'bottom' ||
        obj.mediaPosition === 'center'
          ? obj.mediaPosition
          : 'center';

      const showTextOverlay =
        typeof obj.showTextOverlay === 'boolean' ? obj.showTextOverlay : true;

      const title =
        typeof obj.title === 'string' ? obj.title.trim().slice(0, 100) : '';
      const subtitle =
        typeof obj.subtitle === 'string' ? obj.subtitle.trim().slice(0, 180) : '';
      const ctaLabel =
        typeof obj.ctaLabel === 'string' && obj.ctaLabel.trim()
          ? obj.ctaLabel.trim().slice(0, 40)
          : 'VER KITS';

      const id =
        typeof obj.id === 'string' && obj.id.trim()
          ? obj.id.trim().slice(0, 40)
          : `slide-${idx + 1}`;

      return {
        id,
        mediaType,
        mediaUrl,
        ...(mobileMediaUrl ? { mobileMediaUrl } : {}),
        mediaFit,
        mediaPosition,
        showTextOverlay,
        title,
        subtitle,
        ctaLabel,
        ctaHref: normalizeSlideHref(obj.ctaHref),
        overlayOpacity: clampOverlay(obj.overlayOpacity),
      };
    })
    .filter((s): s is HeroSlide => s !== null)
    .slice(0, MAX_HERO_SLIDES);

  return normalized.length > 0 ? normalized : [{ ...fallbackPrimary }];
}

export function normalizeHeroConfig(raw: unknown): HeroConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_HERO_CONFIG,
      slides: [{ ...DEFAULT_HERO_SLIDE }],
    };
  }

  const obj = raw as Record<string, unknown>;
  const mediaType: HeroMediaType =
    obj.mediaType === 'image' || obj.mediaType === 'video'
      ? obj.mediaType
      : DEFAULT_HERO_CONFIG.mediaType;

  const mediaUrl =
    typeof obj.mediaUrl === 'string' && isValidMediaUrl(obj.mediaUrl)
      ? obj.mediaUrl.trim()
      : DEFAULT_HERO_CONFIG.mediaUrl;

  const title =
    typeof obj.title === 'string' && obj.title.trim().length > 0
      ? obj.title.trim().slice(0, 100)
      : DEFAULT_HERO_CONFIG.title;

  const subtitle =
    typeof obj.subtitle === 'string' && obj.subtitle.trim().length > 0
      ? obj.subtitle.trim().slice(0, 180)
      : DEFAULT_HERO_CONFIG.subtitle;

  const ctaLabel =
    typeof obj.ctaLabel === 'string' && obj.ctaLabel.trim().length > 0
      ? obj.ctaLabel.trim().slice(0, 40)
      : DEFAULT_HERO_CONFIG.ctaLabel;

  const overlayOpacity = clampOverlay(obj.overlayOpacity);
  const fallbackSlide: HeroSlide = {
    id: 'slide-1',
    mediaType,
    mediaUrl,
    showTextOverlay: true,
    title,
    subtitle,
    ctaLabel,
    ctaHref: '#packs-section',
    overlayOpacity,
  };

  const slides = normalizeHeroSlides(obj.slides, fallbackSlide);
  const first = slides[0];
  const marquee = normalizeMarqueeConfig(obj.marquee);
  const showcase = normalizeShowcaseConfig(obj.showcase);
  const activities = normalizeActivitiesConfig(obj.activities);
  const campaign = normalizeCampaignConfig(obj.campaign);

  return {
    mediaType: first.mediaType,
    mediaUrl: first.mediaUrl,
    title: first.title || title,
    subtitle: first.subtitle || subtitle,
    ctaLabel: first.ctaLabel || ctaLabel,
    overlayOpacity: first.overlayOpacity,
    slides,
    marquee,
    showcase,
    activities,
    campaign,
  };
}

export type HeroValidationResult =
  | { ok: true; value: HeroConfig }
  | { ok: false; error: string };

export function validateHeroPayload(body: unknown): HeroValidationResult {
  const { validation } = adminHeroMessages;

  if (!body || typeof body !== 'object') {
    return { ok: false, error: validation.invalidBody };
  }

  const obj = body as Record<string, unknown>;

  if (obj.mediaType !== 'image' && obj.mediaType !== 'video') {
    return { ok: false, error: validation.invalidMediaType };
  }

  const mediaUrl = typeof obj.mediaUrl === 'string' ? obj.mediaUrl.trim() : '';
  if (!isValidMediaUrl(mediaUrl)) {
    return { ok: false, error: validation.invalidMediaUrl };
  }

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title || title.length > 100) {
    return { ok: false, error: validation.titleRequired };
  }

  const subtitle = typeof obj.subtitle === 'string' ? obj.subtitle.trim() : '';
  if (!subtitle || subtitle.length > 180) {
    return { ok: false, error: validation.subtitleRequired };
  }

  const ctaLabel = typeof obj.ctaLabel === 'string' ? obj.ctaLabel.trim() : '';
  if (!ctaLabel || ctaLabel.length > 40) {
    return { ok: false, error: validation.ctaRequired };
  }

  const rawOpacity =
    obj.overlayOpacity === undefined
      ? DEFAULT_HERO_CONFIG.overlayOpacity
      : Number(obj.overlayOpacity);

  if (
    !Number.isFinite(rawOpacity) ||
    rawOpacity < MIN_OVERLAY_OPACITY ||
    rawOpacity > MAX_OVERLAY_OPACITY
  ) {
    return { ok: false, error: validation.invalidOverlay };
  }

  const fallbackSlide: HeroSlide = {
    id: 'slide-1',
    mediaType: obj.mediaType,
    mediaUrl,
    showTextOverlay: true,
    title,
    subtitle,
    ctaLabel,
    ctaHref: '#packs-section',
    overlayOpacity: Math.round(rawOpacity * 100) / 100,
  };

  const slides = normalizeHeroSlides(obj.slides, fallbackSlide);
  const first = slides[0];
  const marquee = normalizeMarqueeConfig(obj.marquee);
  const showcase = normalizeShowcaseConfig(obj.showcase);
  const activities = normalizeActivitiesConfig(obj.activities);
  const campaign = normalizeCampaignConfig(obj.campaign);

  return {
    ok: true,
    value: {
      mediaType: first.mediaType,
      mediaUrl: first.mediaUrl,
      title: first.title || title,
      subtitle: first.subtitle || subtitle,
      ctaLabel: first.ctaLabel || ctaLabel,
      overlayOpacity: first.overlayOpacity,
      slides,
      marquee,
      showcase,
      activities,
      campaign,
    },
  };
}
