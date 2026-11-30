import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_MARQUEE_CONFIG,
  DEFAULT_SHOWCASE_CONFIG,
  isCampaignActive,
  normalizeHeroConfig,
  parseVideoSource,
  validateHeroPayload,
} from './heroConfig';

describe('heroConfig', () => {
  it('devuelve defaults cuando recibe null o formato inválido', () => {
    expect(normalizeHeroConfig(null)).toEqual(DEFAULT_HERO_CONFIG);
    expect(normalizeHeroConfig('invalid')).toEqual(DEFAULT_HERO_CONFIG);
  });

  it('normaliza configuración parcial y clampea overlayOpacity', () => {
    const res = normalizeHeroConfig({
      mediaType: 'image',
      mediaUrl: 'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/hero/test.jpg',
      title: '  NUEVO DROP  ',
      overlayOpacity: 5,
    });

    expect(res).toMatchObject({
      mediaType: 'image',
      mediaUrl:
        'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/hero/test.jpg',
      title: 'NUEVO DROP',
      subtitle: DEFAULT_HERO_CONFIG.subtitle,
      ctaLabel: DEFAULT_HERO_CONFIG.ctaLabel,
      overlayOpacity: 0.85,
      marquee: DEFAULT_MARQUEE_CONFIG,
      showcase: DEFAULT_SHOWCASE_CONFIG,
    });
    expect(res.slides).toHaveLength(1);
  });

  it('rechaza payloads inválidos en validateHeroPayload', () => {
    const badType = validateHeroPayload({
      mediaType: 'gif',
      mediaUrl: 'https://povstore.uy/a.jpg',
      title: 'Hola',
      subtitle: 'Sub',
      ctaLabel: 'VER',
      overlayOpacity: 0.5,
    });
    expect(badType.ok).toBe(false);

    const badUrl = validateHeroPayload({
      mediaType: 'image',
      mediaUrl: 'javascript:alert(1)',
      title: 'Hola',
      subtitle: 'Sub',
      ctaLabel: 'VER',
      overlayOpacity: 0.5,
    });
    expect(badUrl.ok).toBe(false);
  });

  it('acepta un payload válido y recorta espacios', () => {
    const ok = validateHeroPayload({
      mediaType: 'image',
      mediaUrl: 'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/hero/abc.jpg',
      title: '  GRABÁ TODO  ',
      subtitle: '  Nueva temporada  ',
      ctaLabel: '  VER KITS  ',
      overlayOpacity: 0.55,
    });

    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.value).toMatchObject({
        mediaType: 'image',
        mediaUrl:
          'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/hero/abc.jpg',
        title: 'GRABÁ TODO',
        subtitle: 'Nueva temporada',
        ctaLabel: 'VER KITS',
        overlayOpacity: 0.55,
        marquee: DEFAULT_MARQUEE_CONFIG,
        showcase: DEFAULT_SHOWCASE_CONFIG,
      });
      expect(ok.value.slides).toHaveLength(1);
    }
  });

  it('parsea correctamente links de Instagram Reel, YouTube Shorts y MP4', () => {
    const ig = parseVideoSource('https://www.instagram.com/reel/CxYz123AbC/?igsh=foo');
    expect(ig).toEqual({
      kind: 'instagram',
      embedUrl: 'https://www.instagram.com/reel/CxYz123AbC/embed/',
      originalUrl: 'https://www.instagram.com/reel/CxYz123AbC/?igsh=foo',
    });

    const yt = parseVideoSource('https://www.youtube.com/shorts/dQw4w9WgXcQ');
    expect(yt.kind).toBe('youtube');

    const mp4 = parseVideoSource('https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/demo.mp4');
    expect(mp4.kind).toBe('video');

    expect(parseVideoSource('')).toEqual({ kind: 'empty' });
  });

  it('normaliza y valida la sección de actividades', () => {
    const res = normalizeHeroConfig({
      activities: {
        enabled: true,
        eyebrow: '  Por deporte  ',
        title: '  ¿Qué vas a grabar?  ',
        subtitle: '  Elegí tu actividad  ',
        items: [
          {
            id: 'kite',
            label: '  Kite  ',
            imageUrl: 'https://povstore.uy/kite.jpg',
            color: 'ocean',
            href: '/products/sjcam-c200?pack=pack-1',
          },
          {
            id: 'bad-color',
            label: 'Running',
            imageUrl: 'javascript:alert(1)',
            color: 'neon-pink',
            href: 'javascript:void(0)',
          },
        ],
      },
    });

    expect(res.activities.enabled).toBe(true);
    expect(res.activities.eyebrow).toBe('Por deporte');
    expect(res.activities.items).toHaveLength(2);
    expect(res.activities.items[0]).toEqual({
      id: 'kite',
      label: 'Kite',
      imageUrl: 'https://povstore.uy/kite.jpg',
      color: 'ocean',
      href: '/products/sjcam-c200?pack=pack-1',
    });
    expect(res.activities.items[1]).toEqual({
      id: 'bad-color',
      label: 'Running',
      imageUrl: '',
      color: 'charcoal',
      href: '#packs-section',
    });
  });

  it('normaliza campañas y respeta fecha de vencimiento', () => {
    const bf = normalizeHeroConfig({
      campaign: {
        preset: 'black-friday',
        badgeText: '  BLACK WEEKEND  ',
        endsAt: '2099-12-31',
      },
    });
    expect(bf.campaign.preset).toBe('black-friday');
    expect(bf.campaign.badgeText).toBe('BLACK WEEKEND');
    expect(isCampaignActive(bf.campaign)).toBe(true);

    const expired = normalizeHeroConfig({
      campaign: {
        preset: 'navidad',
        endsAt: '2020-01-01',
      },
    });
    expect(isCampaignActive(expired.campaign)).toBe(false);

    const invalidPreset = normalizeHeroConfig({
      campaign: { preset: 'unknown-mode' },
    });
    expect(invalidPreset.campaign.preset).toBe('default');
    expect(isCampaignActive(invalidPreset.campaign)).toBe(false);
  });
});
