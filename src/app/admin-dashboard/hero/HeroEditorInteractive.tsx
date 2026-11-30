'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Film,
  GripVertical,
  Image as ImageIcon,
  Info,
  Landmark,
  Loader2,
  MessageCircle,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Truck,
  CreditCard,
  UploadCloud,
} from 'lucide-react';
import MarqueeBanner from '@/app/homepage/components/MarqueeBanner';
import ShowcaseEditorTab from './ShowcaseEditorTab';
import ActivitiesEditorTab from './ActivitiesEditorTab';
import CampaignEditorTab from './CampaignEditorTab';
import { adminFetch, AdminFetchError } from '@/lib/api/adminFetch';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_HERO_SLIDE,
  HERO_TRUST_ITEMS,
  HeroConfig,
  HeroMediaType,
  HeroSlide,
  MAX_HERO_SLIDES,
  MAX_MARQUEE_GAP,
  MAX_MARQUEE_MESSAGES,
  MAX_OVERLAY_OPACITY,
  MIN_MARQUEE_GAP,
  MIN_OVERLAY_OPACITY,
  MarqueeTheme,
} from '@/lib/hero/heroConfig';
import { adminHeroMessages } from '@/messages/adminHeroMessages';

interface HeroApiGetResponse {
  config: HeroConfig;
  isDefault: boolean;
  tableReady: boolean;
}

interface HeroUploadResponse {
  ok: true;
  mediaType: HeroMediaType;
  mediaUrl: string;
  sizeBytes: number;
  originalSizeBytes: number;
}

interface MediaMeta {
  width: number;
  height: number;
  durationSec?: number;
}

const OVERLAY_PRESETS = [
  { label: 'Claro', value: 0.35 },
  { label: 'Equilibrado', value: 0.55 },
  { label: 'Recomendado', value: 0.65 },
  { label: 'Oscuro', value: 0.8 },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

const MARQUEE_THEME_OPTIONS: Array<{
  id: MarqueeTheme;
  label: string;
  swatch: string;
}> = [
  { id: 'dark-red', label: 'Negro + Rojo', swatch: 'bg-neutral-950 border-red-500' },
  { id: 'dark-gold', label: 'Negro + Dorado', swatch: 'bg-neutral-950 border-amber-400' },
  { id: 'brand-red', label: 'Rojo POV', swatch: 'bg-red-600 border-red-700' },
];

const MARQUEE_SPEED_PRESETS = [
  { label: 'Lenta', value: 36 },
  { label: 'Normal', value: 26 },
  { label: 'Rápida', value: 18 },
];

const MARQUEE_EMOJI_PRESETS = [
  '🚚',
  '💳',
  '💸',
  '🔥',
  '⚡',
  '✨',
  '💥',
  '🏷️',
  '🎥',
  '⭐',
  '💬',
  '🎁',
  '',
];

const MARQUEE_GAP_PRESETS = [
  { label: 'Compacto', value: 20 },
  { label: 'Normal', value: 40 },
  { label: 'Amplio', value: 64 },
  { label: 'Muy amplio', value: 88 },
];

const SLIDE_CTA_HREF_PRESETS = [
  { label: 'Bajar a Kits (#packs-section)', value: '#packs-section' },
  { label: 'Página SJCAM C200', value: '/products/sjcam-c200' },
  { label: 'Página SJCAM C100+', value: '/products/sjcam-c100plus' },
  { label: 'Página Accesorios', value: '/accessories' },
];

function configsEqual(a: HeroConfig, b: HeroConfig): boolean {
  return (
    a.mediaType === b.mediaType &&
    a.mediaUrl === b.mediaUrl &&
    a.title === b.title &&
    a.subtitle === b.subtitle &&
    a.ctaLabel === b.ctaLabel &&
    Math.abs(a.overlayOpacity - b.overlayOpacity) < 0.001 &&
    a.slides.length === b.slides.length &&
    a.slides.every(
      (s, i) =>
        s.id === b.slides[i]?.id &&
        s.mediaType === b.slides[i]?.mediaType &&
        s.mediaUrl === b.slides[i]?.mediaUrl &&
        (s.mobileMediaUrl || '') === (b.slides[i]?.mobileMediaUrl || '') &&
        (s.mediaFit || 'cover') === (b.slides[i]?.mediaFit || 'cover') &&
        (s.mediaPosition || 'center') === (b.slides[i]?.mediaPosition || 'center') &&
        s.showTextOverlay === b.slides[i]?.showTextOverlay &&
        s.title === b.slides[i]?.title &&
        s.subtitle === b.slides[i]?.subtitle &&
        s.ctaLabel === b.slides[i]?.ctaLabel &&
        s.ctaHref === b.slides[i]?.ctaHref &&
        Math.abs(s.overlayOpacity - (b.slides[i]?.overlayOpacity ?? 0.65)) < 0.001
    ) &&
    a.marquee.enabled === b.marquee.enabled &&
    a.marquee.theme === b.marquee.theme &&
    a.marquee.speedSeconds === b.marquee.speedSeconds &&
    a.marquee.itemGapPx === b.marquee.itemGapPx &&
    a.marquee.messages.length === b.marquee.messages.length &&
    a.marquee.messages.every(
      (m, i) =>
        m.emoji === b.marquee.messages[i]?.emoji && m.text === b.marquee.messages[i]?.text
    ) &&
    a.showcase.enabled === b.showcase.enabled &&
    a.showcase.title === b.showcase.title &&
    a.showcase.subtitle === b.showcase.subtitle &&
    a.showcase.items.length === b.showcase.items.length &&
    a.showcase.items.every(
      (it, i) =>
        it.id === b.showcase.items[i]?.id &&
        it.title === b.showcase.items[i]?.title &&
        it.subtitle === b.showcase.items[i]?.subtitle &&
        it.duration === b.showcase.items[i]?.duration &&
        it.sourceUrl === b.showcase.items[i]?.sourceUrl
    ) &&
    a.activities.enabled === b.activities.enabled &&
    a.activities.eyebrow === b.activities.eyebrow &&
    a.activities.title === b.activities.title &&
    a.activities.subtitle === b.activities.subtitle &&
    a.activities.items.length === b.activities.items.length &&
    a.activities.items.every(
      (it, i) =>
        it.id === b.activities.items[i]?.id &&
        it.label === b.activities.items[i]?.label &&
        it.imageUrl === b.activities.items[i]?.imageUrl &&
        it.color === b.activities.items[i]?.color &&
        it.href === b.activities.items[i]?.href
    ) &&
    a.campaign.preset === b.campaign.preset &&
    a.campaign.badgeText === b.campaign.badgeText &&
    a.campaign.pageTitle === b.campaign.pageTitle &&
    a.campaign.pageSubtitle === b.campaign.pageSubtitle &&
    a.campaign.showHeaderBadge === b.campaign.showHeaderBadge &&
    a.campaign.showProductSeal === b.campaign.showProductSeal &&
    a.campaign.showNavLink === b.campaign.showNavLink &&
    (a.campaign.endsAt || '') === (b.campaign.endsAt || '')
  );
}

export default function HeroEditorInteractive() {
  const [config, setConfig] = useState<HeroConfig>(DEFAULT_HERO_CONFIG);
  const [savedConfig, setSavedConfig] = useState<HeroConfig>(DEFAULT_HERO_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tableReady, setTableReady] = useState(true);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState<'hero' | 'activities' | 'showcase' | 'campaign'>('hero');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [draggedSlideIdx, setDraggedSlideIdx] = useState<number | null>(null);
  const [dragOverSlideIdx, setDragOverSlideIdx] = useState<number | null>(null);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [showAdvancedUrl, setShowAdvancedUrl] = useState(false);
  const [showSpecsGuide, setShowSpecsGuide] = useState(true);
  const [openEmojiIdx, setOpenEmojiIdx] = useState<number | null>(null);
  const [lastUploadSummary, setLastUploadSummary] = useState<{
    message: string;
    sizeBytes: number;
    originalSizeBytes: number;
  } | null>(null);
  const [mediaMeta, setMediaMeta] = useState<MediaMeta | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileFileInputRef = useRef<HTMLInputElement | null>(null);

  const slides =
    config.slides && config.slides.length > 0 ? config.slides : [DEFAULT_HERO_SLIDE];
  const safeSlideIdx = activeSlideIdx >= slides.length ? 0 : activeSlideIdx;
  const activeSlide = slides[safeSlideIdx];

  const updateActiveSlide = (patch: Partial<HeroSlide>) => {
    setConfig((prev) => {
      const currentSlides =
        prev.slides && prev.slides.length > 0 ? prev.slides : [DEFAULT_HERO_SLIDE];
      const idx = activeSlideIdx >= currentSlides.length ? 0 : activeSlideIdx;
      const nextSlides = currentSlides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      const first = nextSlides[0];
      return {
        ...prev,
        slides: nextSlides,
        mediaType: first.mediaType,
        mediaUrl: first.mediaUrl,
        title: first.title || prev.title,
        subtitle: first.subtitle || prev.subtitle,
        ctaLabel: first.ctaLabel || prev.ctaLabel,
        overlayOpacity: first.overlayOpacity,
      };
    });
  };

  const addSlide = () => {
    if (slides.length >= MAX_HERO_SLIDES) return;
    const nextIdx = slides.length;
    const newSlide: HeroSlide = {
      id: `slide-${Date.now()}`,
      mediaType: 'image',
      mediaUrl: DEFAULT_HERO_SLIDE.mediaUrl,
      showTextOverlay: true,
      title: `PROMO #${nextIdx + 1}`,
      subtitle: 'Subí tu banner horizontal y opcionalmente una versión 1:1 para celular',
      ctaLabel: 'VER KITS',
      ctaHref: '#packs-section',
      overlayOpacity: 0.55,
    };
    setConfig((prev) => ({
      ...prev,
      slides: [...(prev.slides?.length ? prev.slides : [DEFAULT_HERO_SLIDE]), newSlide],
    }));
    setActiveSlideIdx(nextIdx);
  };

  const reorderSlides = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= slides.length) return;
    setConfig((prev) => {
      const currentSlides =
        prev.slides && prev.slides.length > 0 ? [...prev.slides] : [DEFAULT_HERO_SLIDE];
      const [moved] = currentSlides.splice(fromIdx, 1);
      currentSlides.splice(toIdx, 0, moved);
      const first = currentSlides[0];
      return {
        ...prev,
        slides: currentSlides,
        mediaType: first.mediaType,
        mediaUrl: first.mediaUrl,
        title: first.title || prev.title,
        subtitle: first.subtitle || prev.subtitle,
        ctaLabel: first.ctaLabel || prev.ctaLabel,
        overlayOpacity: first.overlayOpacity,
      };
    });
    setActiveSlideIdx(toIdx);
  };

  const removeActiveSlide = () => {
    if (slides.length <= 1) return;
    setConfig((prev) => {
      const nextSlides = prev.slides.filter((_, i) => i !== safeSlideIdx);
      const first = nextSlides[0];
      return {
        ...prev,
        slides: nextSlides,
        mediaType: first.mediaType,
        mediaUrl: first.mediaUrl,
        title: first.title || prev.title,
        subtitle: first.subtitle || prev.subtitle,
        ctaLabel: first.ctaLabel || prev.ctaLabel,
        overlayOpacity: first.overlayOpacity,
      };
    });
    setActiveSlideIdx(Math.max(0, safeSlideIdx - 1));
  };

  const isDirty = useMemo(() => !configsEqual(config, savedConfig), [config, savedConfig]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<HeroApiGetResponse>('/api/admin/hero');
        if (!active) return;
        setConfig(res.config);
        setSavedConfig(res.config);
        setTableReady(res.tableReady);
        setAuthError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof AdminFetchError && (err.status === 401 || err.status === 403)) {
          setAuthError(err.message);
        } else {
          toast.error('No se pudo cargar la configuración actual del banner.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Reset media dimensions when URL changes
  useEffect(() => {
    setMediaMeta(null);
  }, [config.mediaUrl, config.mediaType]);

  const mediaWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (mediaMeta) {
      if (config.mediaType === 'image' && mediaMeta.width < 1200) {
        warnings.push(
          `Resolución baja (${mediaMeta.width}×${mediaMeta.height} px). Para pantallas grandes se recomienda al menos 1600 px de ancho.`
        );
      }
      if (mediaMeta.height > mediaMeta.width) {
        warnings.push(
          `El archivo es vertical (${mediaMeta.width}×${mediaMeta.height} px). En desktop se recortará arriba y abajo; probá la vista previa en ambos modos.`
        );
      }
      if (
        config.mediaType === 'video' &&
        mediaMeta.durationSec &&
        mediaMeta.durationSec > 20
      ) {
        warnings.push(
          `El video dura ${Math.round(mediaMeta.durationSec)}s. Lo ideal para un banner en loop son 5 a 12 segundos.`
        );
      }
    }
    if (
      lastUploadSummary &&
      config.mediaType === 'video' &&
      lastUploadSummary.sizeBytes > 10 * 1024 * 1024
    ) {
      warnings.push(
        `El video pesa ${formatBytes(lastUploadSummary.sizeBytes)}. Si podés comprimirlo por debajo de 8 MB, va a cargar mucho más rápido en 4G/5G.`
      );
    }
    return warnings;
  }, [mediaMeta, config.mediaType, lastUploadSummary]);

  const uploadFile = async (file: File, target: 'desktop' | 'mobile' = 'desktop') => {
    if (target === 'mobile') setUploadingMobile(true);
    else setUploading(true);
    setLastUploadSummary(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await adminFetch<HeroUploadResponse>('/api/admin/hero/upload', {
        method: 'POST',
        body: formData,
      });

      if (target === 'mobile') {
        updateActiveSlide({ mobileMediaUrl: res.mediaUrl });
        toast.success('Versión celular (1:1) subida. Tocá "Guardar y publicar".');
      } else {
        updateActiveSlide({
          mediaType: res.mediaType,
          mediaUrl: res.mediaUrl,
        });

        const savedPct =
          res.originalSizeBytes > 0
            ? Math.round((1 - res.sizeBytes / res.originalSizeBytes) * 100)
            : 0;

        if (res.mediaType === 'image' && res.sizeBytes < res.originalSizeBytes) {
          setLastUploadSummary({
            message: `Imagen optimizada automáticamente: ${formatBytes(res.originalSizeBytes)} → ${formatBytes(res.sizeBytes)} (−${savedPct}%)`,
            sizeBytes: res.sizeBytes,
            originalSizeBytes: res.originalSizeBytes,
          });
        } else {
          setLastUploadSummary({
            message: `${res.mediaType === 'image' ? 'Imagen' : 'Video'} listo (${formatBytes(res.sizeBytes)}). Revisá la vista previa y tocá "Guardar y publicar".`,
            sizeBytes: res.sizeBytes,
            originalSizeBytes: res.originalSizeBytes,
          });
        }

        toast.success('Archivo subido. Revisá la vista previa y guardá los cambios.');
      }
    } catch (err) {
      const message =
        err instanceof AdminFetchError ? err.message : 'Error al subir el archivo.';
      toast.error(message);
    } finally {
      if (target === 'mobile') {
        setUploadingMobile(false);
        if (mobileFileInputRef.current) mobileFileInputRef.current.value = '';
      } else {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadFile(file);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await adminFetch<{ ok: true; config: HeroConfig }>('/api/admin/hero', {
        method: 'PATCH',
        body: JSON.stringify(config),
      });
      setConfig(res.config);
      setSavedConfig(res.config);
      setTableReady(true);
      toast.success(adminHeroMessages.persistence.saved);
    } catch (err) {
      const message =
        err instanceof AdminFetchError
          ? err.message
          : adminHeroMessages.persistence.saveError;
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setConfig(savedConfig);
    setLastUploadSummary(null);
    toast('Cambios descartados.');
  };

  const handleRestoreDefaults = () => {
    setConfig({ ...DEFAULT_HERO_CONFIG });
    setLastUploadSummary({
      message: 'Se cargó el banner original por defecto. Tocá "Guardar y publicar" para aplicarlo.',
      sizeBytes: 0,
      originalSizeBytes: 0,
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-16 bg-neutral-200 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-[520px] bg-neutral-200 rounded-2xl" />
          <div className="lg:col-span-5 h-[520px] bg-neutral-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center border border-neutral-200 shadow-sm max-w-lg mx-auto my-12">
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-neutral-900 mb-2">Acceso restringido</h3>
        <p className="text-sm text-neutral-600 mb-5">{authError}</p>
        <Link
          href="/admin-login"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
        >
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  const previewUrl =
    (previewMode === 'mobile' && activeSlide.mobileMediaUrl) || activeSlide.mediaUrl;
  const previewIsVideo =
    activeSlide.mediaType === 'video' &&
    !(
      previewMode === 'mobile' &&
      activeSlide.mobileMediaUrl &&
      /\.(jpe?g|png|webp)(\?|$)/i.test(activeSlide.mobileMediaUrl)
    );
  const isWebm = previewUrl.toLowerCase().split('?')[0].endsWith('.webm');
  const contrastLabel =
    activeSlide.overlayOpacity >= 0.45
      ? { text: 'Lectura óptima', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
      : activeSlide.overlayOpacity >= 0.3
        ? { text: 'Contraste medio', color: 'text-amber-700 bg-amber-50 border-amber-200' }
        : { text: 'Bajo contraste', color: 'text-red-700 bg-red-50 border-red-200' };

  return (
    <div className="space-y-6">
      {/* TOP STUDIO HEADER */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link
            href="/admin-dashboard"
            className="mt-0.5 p-2 rounded-lg border border-neutral-200 hover:bg-neutral-100 text-neutral-600 hover:text-neutral-900 transition-colors"
            title="Volver al panel"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl lg:text-2xl font-heading font-bold text-neutral-900">
                Banner de Portada (Hero)
              </h1>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Cambios sin guardar
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Publicado en tienda
                </span>
              )}
            </div>
            <p className="text-xs lg:text-sm text-neutral-500 mt-0.5">
              Gestioná el fondo (imagen o video), el contraste y los textos principales de la home.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs lg:text-sm font-medium text-neutral-700 transition-colors"
          >
            Ver tienda
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          {isDirty && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={saving}
              className="px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs lg:text-sm font-medium text-neutral-700 transition-colors"
            >
              Descartar
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving || uploading || !isDirty}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 disabled:text-neutral-500 text-white text-xs lg:text-sm font-semibold shadow-sm transition-colors"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? 'Publicando...' : 'Guardar y publicar'}
          </button>
        </div>
      </div>

      {!tableReady && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Falta ejecutar la migración en Supabase</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Ejecutá <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">migrations/20261126_site_hero_settings.sql</code> en Supabase Studio para habilitar el guardado permanente.
            </p>
          </div>
        </div>
      )}

      {/* PESTAÑAS DEL EDITOR DE HOME */}
      <div className="inline-flex flex-wrap rounded-xl border border-neutral-200 bg-white p-1 shadow-sm gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('hero')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === 'hero'
              ? 'bg-neutral-900 text-white shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          Portada y Marquee
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activities')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === 'activities'
              ? 'bg-neutral-900 text-white shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          Actividades / Usos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('showcase')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === 'showcase'
              ? 'bg-neutral-900 text-white shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          Mirá cómo graba (Reels / Videos)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('campaign')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
            activeTab === 'campaign'
              ? 'bg-neutral-900 text-white shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          Campañas / Modos
        </button>
      </div>

      {activeTab === 'campaign' ? (
        <CampaignEditorTab
          campaign={config.campaign}
          onChange={(nextCampaign) =>
            setConfig((prev) => ({ ...prev, campaign: nextCampaign }))
          }
          onSyncMarqueeTheme={(nextTheme) =>
            setConfig((prev) => ({
              ...prev,
              marquee: { ...prev.marquee, theme: nextTheme },
            }))
          }
        />
      ) : activeTab === 'activities' ? (
        <ActivitiesEditorTab
          activities={config.activities}
          onChange={(nextActivities) =>
            setConfig((prev) => ({ ...prev, activities: nextActivities }))
          }
        />
      ) : activeTab === 'showcase' ? (
        <ShowcaseEditorTab
          showcase={config.showcase}
          onChange={(nextShowcase) =>
            setConfig((prev) => ({ ...prev, showcase: nextShowcase }))
          }
        />
      ) : (
      /* MAIN 2-COLUMN STUDIO GRID */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: STICKY LIVE PREVIEW + MEDIA SPECS */}
        <div className="lg:col-span-7 lg:sticky lg:top-6 space-y-5">
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm overflow-hidden">
            {/* Preview Toolbar */}
            <div className="px-5 py-3.5 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-neutral-900">Vista previa en vivo</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-100 text-neutral-600">
                  {config.mediaType === 'video' ? (
                    <>
                      <Film className="w-3 h-3" /> Video
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-3 h-3" /> Imagen
                    </>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSafeZone((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    showSafeZone
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  {showSafeZone ? 'Ocultar guía' : 'Guía de encuadre'}
                </button>

                <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('desktop')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                      previewMode === 'desktop'
                        ? 'bg-white text-neutral-900 shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('mobile')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors ${
                      previewMode === 'mobile'
                        ? 'bg-white text-neutral-900 shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Celular
                  </button>
                </div>
              </div>
            </div>

            {/* Preview Canvas */}
            <div className="p-4 lg:p-5 bg-neutral-950/[0.04] flex justify-center">
              <div
                className={`relative overflow-hidden bg-black flex flex-col justify-between transition-all duration-300 shadow-xl ${
                  previewMode === 'mobile'
                    ? 'w-[310px] rounded-[28px] border-[6px] border-neutral-900'
                    : 'w-full rounded-xl border border-neutral-200'
                }`}
              >
                {/* Marquee Preview (fixed top) */}
                <MarqueeBanner config={config.marquee} compact />

                {/* Mini Navbar Preview */}
                <div className="bg-black border-b border-white/10 px-3 py-2 flex items-center justify-between text-[9px] text-white/80">
                  <span className="font-black tracking-tight text-white">POV Store</span>
                  {previewMode === 'desktop' ? (
                    <div className="flex items-center gap-3 font-bold uppercase tracking-wider text-[8px] text-neutral-300">
                      <span>Kits</span>
                      <span>Cámaras</span>
                      <span>Accesorios</span>
                      <span>Soporte</span>
                    </div>
                  ) : (
                    <span className="text-neutral-400">☰</span>
                  )}
                </div>

                {/* Hero Area (Preview matches new TuRación-style dark rounded hero) */}
                <div className="bg-[#0B0C10] p-2.5 space-y-2.5">
                  <div
                    className={`relative w-full rounded-xl overflow-hidden flex items-center justify-center text-center border border-white/10 ${
                      activeSlide.mediaFit === 'contain' ? 'bg-black' : 'bg-neutral-900'
                    } ${
                      previewMode === 'mobile' ? 'aspect-square' : 'aspect-[16/5.4] min-h-[210px]'
                    }`}
                  >
                    <div className="absolute inset-0 z-0">
                      {!previewIsVideo ? (
                        <Image
                          src={previewUrl}
                          alt={activeSlide.title || 'Vista previa'}
                          fill
                          unoptimized
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth && img.naturalHeight) {
                              setMediaMeta({
                                width: img.naturalWidth,
                                height: img.naturalHeight,
                              });
                            }
                          }}
                          className={`${
                            activeSlide.mediaFit === 'contain'
                              ? 'object-contain bg-[#0B0C10]'
                              : 'object-cover'
                          } ${
                            activeSlide.mediaPosition === 'top'
                              ? 'object-top'
                              : activeSlide.mediaPosition === 'bottom'
                              ? 'object-bottom'
                              : 'object-center'
                          }`}
                        />
                      ) : (
                        <video
                          key={previewUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          onLoadedMetadata={(e) => {
                            const v = e.currentTarget;
                            if (v.videoWidth && v.videoHeight) {
                              setMediaMeta({
                                width: v.videoWidth,
                                height: v.videoHeight,
                                durationSec: Number.isFinite(v.duration) ? v.duration : undefined,
                              });
                            }
                          }}
                          className={`w-full h-full ${
                            activeSlide.mediaFit === 'contain'
                              ? 'object-contain bg-[#0B0C10]'
                              : 'object-cover'
                          } ${
                            activeSlide.mediaPosition === 'top'
                              ? 'object-top'
                              : activeSlide.mediaPosition === 'bottom'
                              ? 'object-bottom'
                              : 'object-center'
                          }`}
                        >
                          <source
                            src={previewUrl}
                            type={isWebm ? 'video/webm' : 'video/mp4'}
                          />
                        </video>
                      )}

                      {activeSlide.showTextOverlay && (
                        <div
                          className="absolute inset-0 bg-black transition-opacity duration-200"
                          style={{ opacity: activeSlide.overlayOpacity }}
                        />
                      )}
                    </div>

                    {/* Safe zone overlay guide */}
                    {showSafeZone && (
                      <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center">
                        <div
                          className={`border-2 border-dashed border-amber-400/80 rounded-lg flex items-start justify-center p-2 ${
                            previewMode === 'desktop' ? 'w-[42%] h-[82%]' : 'w-[86%] h-[78%]'
                          }`}
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-amber-400 text-neutral-950 px-2 py-0.5 rounded">
                            {previewMode === 'desktop'
                              ? 'Zona visible también en celular'
                              : 'Zona segura celular'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Center copy */}
                    {activeSlide.showTextOverlay && (
                      <div className="relative z-10 px-5 max-w-xl">
                        <h2
                          className={`font-black italic text-white uppercase tracking-tighter mb-2 drop-shadow-2xl leading-[1.08] ${
                            previewMode === 'mobile' ? 'text-2xl' : 'text-2xl xl:text-4xl'
                          }`}
                        >
                          {activeSlide.title || 'TÍTULO DEL HERO'}
                        </h2>
                        <p
                          className={`text-gray-200 mb-4 font-medium drop-shadow-md ${
                            previewMode === 'mobile' ? 'text-xs' : 'text-xs xl:text-sm'
                          }`}
                        >
                          {activeSlide.subtitle || 'Subtítulo descriptivo'}
                        </p>
                        <span
                          className={`inline-flex items-center justify-center bg-red-600 text-white font-black rounded-full uppercase tracking-widest shadow-[0_10px_24px_rgba(220,38,38,0.45)] ${
                            previewMode === 'mobile'
                              ? 'text-[10px] px-5 py-2'
                              : 'text-[11px] px-6 py-2.5'
                          }`}
                        >
                          {activeSlide.ctaLabel || 'VER KITS'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Dots preview */}
                  {slides.length > 1 && (
                    <div className="flex items-center justify-center gap-1.5">
                      {slides.map((s, idx) => (
                        <button
                          key={s.id || idx}
                          type="button"
                          onClick={() => setActiveSlideIdx(idx)}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === safeSlideIdx ? 'w-5 bg-red-600' : 'w-1.5 bg-white/30'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* 4 tarjetas blancas elevadas sobre el fondo oscuro */}
                  <div
                    className={`grid gap-2 ${
                      previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-4'
                    }`}
                  >
                    {(previewMode === 'mobile'
                      ? HERO_TRUST_ITEMS.slice(0, 1)
                      : HERO_TRUST_ITEMS
                    ).map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-xl px-2.5 py-2 flex items-center gap-1.5 text-left"
                      >
                        <span className="w-5 h-5 rounded-full bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
                          {item.id === 'shipping' && <Truck className="w-3 h-3" />}
                          {item.id === 'mercadopago' && <CreditCard className="w-3 h-3" />}
                          {item.id === 'transfer' && <Landmark className="w-3 h-3" />}
                          {item.id === 'whatsapp' && <MessageCircle className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[8px] font-extrabold text-neutral-900 leading-tight truncate">
                            {item.title}
                          </p>
                          <p className="text-[7px] text-neutral-500 leading-tight truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Active file metadata strip */}
            <div className="px-5 py-3 bg-neutral-50 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  <strong className="text-neutral-800">Tipo:</strong>{' '}
                  {config.mediaType === 'video' ? 'Video' : 'Imagen'}
                </span>
                {mediaMeta && (
                  <span>
                    <strong className="text-neutral-800">Resolución:</strong> {mediaMeta.width}×
                    {mediaMeta.height} px
                  </span>
                )}
                {mediaMeta?.durationSec ? (
                  <span>
                    <strong className="text-neutral-800">Duración:</strong>{' '}
                    {mediaMeta.durationSec.toFixed(1)}s
                  </span>
                ) : null}
              </div>
              <span className="text-[11px] text-neutral-400">
                Oscurecimiento: {Math.round(config.overlayOpacity * 100)}%
              </span>
            </div>
          </div>

          {/* SMART MEDIA WARNINGS */}
          {mediaWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Recomendaciones sobre el archivo actual
              </div>
              <ul className="list-disc pl-5 text-xs text-amber-800 space-y-1">
                {mediaWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* SPECIFICATIONS & BEST PRACTICES CARD */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSpecsGuide((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-neutral-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-red-600" />
                <span className="text-sm font-semibold text-neutral-900">
                  Guía de tamaños y formatos recomendados
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-neutral-500 transition-transform ${
                  showSpecsGuide ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showSpecsGuide && (
              <div className="px-5 pb-5 pt-1 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-100">
                {/* Imagen specs */}
                <div className="rounded-xl bg-neutral-50 border border-neutral-200/70 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                    <ImageIcon className="w-4 h-4 text-red-600" />
                    Si subís una imagen
                  </div>
                  <ul className="text-xs text-neutral-600 space-y-1.5 leading-relaxed">
                    <li>
                      <strong className="text-neutral-900">Desktop (llenar completo):</strong> 1920 ×
                      620 px (panorámico ~3:1). Si subís 16:9 (1600×900), usá{' '}
                      <em>Encajar completa</em>.
                    </li>
                    <li>
                      <strong className="text-neutral-900">Celular (opcional):</strong> 1080 × 1080
                      px (cuadrado 1:1).
                    </li>
                    <li>
                      <strong className="text-neutral-900">Formatos:</strong> JPG, PNG o WebP
                      (máx. 15 MB).
                    </li>
                    <li>
                      <strong className="text-neutral-900">Optimización automática:</strong> el
                      servidor la achica a 1600 px (~150 KB) para carga rápida.
                    </li>
                    <li>
                      <strong className="text-neutral-900">Encuadre:</strong> dejá el foco en el
                      centro; en celular se recortan los costados.
                    </li>
                  </ul>
                </div>

                {/* Video specs */}
                <div className="rounded-xl bg-neutral-50 border border-neutral-200/70 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-800">
                    <Film className="w-4 h-4 text-red-600" />
                    Si subís un video
                  </div>
                  <ul className="text-xs text-neutral-600 space-y-1.5 leading-relaxed">
                    <li>
                      <strong className="text-neutral-900">Resolución ideal:</strong> 1920 × 1080 px
                      o 1280 × 720 px (16:9).
                    </li>
                    <li>
                      <strong className="text-neutral-900">Formatos:</strong> MP4 (H.264) o WebM.
                    </li>
                    <li>
                      <strong className="text-neutral-900">Duración y peso:</strong> 5 a 10 seg en
                      loop, sin audio. Ideal &lt; 8 MB (límite 25 MB).
                    </li>
                    <li>
                      <strong className="text-neutral-900">Tip móvil:</strong> videos livianos
                      arrancan al instante en 4G/5G y cuidan tu tráfico.
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CONTROLS */}
        <form onSubmit={handleSave} className="lg:col-span-5 space-y-5">
          {/* SLIDE SELECTOR (Carrusel de hasta 5 banners) */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
                  Slides del Carrusel ({slides.length}/{MAX_HERO_SLIDES})
                </h2>
                <p className="text-xs text-neutral-500">
                  Con 2 o más slides se activa el carrusel con flechas y vista lateral.
                </p>
              </div>
              {slides.length < MAX_HERO_SLIDES && (
                <button
                  type="button"
                  onClick={addSlide}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar slide
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {slides.map((s, idx) => {
                const active = idx === safeSlideIdx;
                const isDragOver = dragOverSlideIdx === idx && draggedSlideIdx !== idx;
                return (
                  <button
                    key={s.id || idx}
                    type="button"
                    draggable={slides.length > 1}
                    onDragStart={() => setDraggedSlideIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverSlideIdx(idx);
                    }}
                    onDragLeave={() => setDragOverSlideIdx(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedSlideIdx !== null) {
                        reorderSlides(draggedSlideIdx, idx);
                      }
                      setDraggedSlideIdx(null);
                      setDragOverSlideIdx(null);
                    }}
                    onDragEnd={() => {
                      setDraggedSlideIdx(null);
                      setDragOverSlideIdx(null);
                    }}
                    onClick={() => setActiveSlideIdx(idx)}
                    title={slides.length > 1 ? 'Arrastrá para cambiar el orden' : undefined}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      slides.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
                    } ${
                      active
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                    } ${isDragOver ? 'ring-2 ring-red-500 scale-105' : ''}`}
                  >
                    {slides.length > 1 && (
                      <GripVertical className="w-3.5 h-3.5 opacity-50 flex-shrink-0" />
                    )}
                    <span>Slide {idx + 1}</span>
                  </button>
                );
              })}

              {slides.length > 1 && (
                <div className="ml-auto flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => reorderSlides(safeSlideIdx, safeSlideIdx - 1)}
                      disabled={safeSlideIdx === 0}
                      title="Mover slide a la izquierda"
                      className="px-2 py-1 text-xs font-bold text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-30"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onClick={() => reorderSlides(safeSlideIdx, safeSlideIdx + 1)}
                      disabled={safeSlideIdx === slides.length - 1}
                      title="Mover slide a la derecha"
                      className="px-2 py-1 text-xs font-bold text-neutral-600 hover:bg-neutral-200/70 disabled:opacity-30 border-l border-neutral-200"
                    >
                      →
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={removeActiveSlide}
                    className="inline-flex items-center gap-1 text-xs font-medium text-neutral-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Quitar
                  </button>
                </div>
              )}
            </div>
            {slides.length > 1 && (
              <p className="text-[11px] text-neutral-400">
                Tip: arrastrá un slide sobre otro (o usá ← →) para elegir cuál aparece primero.
              </p>
            )}
          </div>

          {/* CARD 1: MEDIA UPLOAD */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
                1. Fondo — Slide {safeSlideIdx + 1}
              </h2>
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar original
              </button>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                  fileInputRef.current?.click();
                }
              }}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? 'border-red-500 bg-red-50/70 scale-[1.01]'
                  : 'border-neutral-300 hover:border-red-400 hover:bg-neutral-50'
              } ${uploading ? 'opacity-70 pointer-events-none' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                onChange={handleFileChange}
                className="hidden"
              />

              {uploading ? (
                <div className="space-y-2 py-2">
                  <Loader2 className="w-8 h-8 text-red-600 animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-neutral-900">
                    Subiendo y optimizando archivo...
                  </p>
                  <p className="text-xs text-neutral-500">
                    Esto puede demorar unos segundos si es un video.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      Arrastrá una imagen o video acá
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      o <span className="text-red-600 font-semibold underline">elegí un archivo</span>{' '}
                      desde tu computadora o celular
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {['JPG', 'PNG', 'WebP', 'MP4', 'WebM'].map((fmt) => (
                      <span
                        key={fmt}
                        className="px-2 py-0.5 rounded bg-neutral-100 text-[10px] font-semibold text-neutral-600"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {lastUploadSummary && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-emerald-800">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>{lastUploadSummary.message}</span>
              </div>
            )}

            {/* Ajuste y encuadre del fondo */}
            <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-neutral-800">Ajuste de imagen</p>
                  <p className="text-[11px] text-neutral-500">
                    Si tu banner tiene texto y se corta arriba/abajo, usá <strong>Encajar completa</strong>.
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ mediaFit: 'cover' })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      (activeSlide.mediaFit || 'cover') === 'cover'
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Llenar
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ mediaFit: 'contain' })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      activeSlide.mediaFit === 'contain'
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Encajar completa
                  </button>
                </div>
              </div>

              {(activeSlide.mediaFit || 'cover') === 'cover' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200/70">
                  <span className="text-[11px] font-semibold text-neutral-600">
                    Posición vertical del recorte
                  </span>
                  <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                    {(
                      [
                        { id: 'top', label: 'Arriba' },
                        { id: 'center', label: 'Centro' },
                        { id: 'bottom', label: 'Abajo' },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => updateActiveSlide({ mediaPosition: pos.id })}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          (activeSlide.mediaPosition || 'center') === pos.id
                            ? 'bg-neutral-900 text-white'
                            : 'text-neutral-600 hover:text-neutral-900'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Versión dedicada para Celular (1:1 opcional) */}
            <div className="rounded-xl bg-neutral-50 border border-neutral-200/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-neutral-800">
                    Versión exclusiva para celular (1:1 · opcional)
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Ideal si diseñaste un banner cuadrado (1080×1080 px) para celular.
                  </p>
                </div>
                <input
                  ref={mobileFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadFile(f, 'mobile');
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingMobile}
                  onClick={() => mobileFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-semibold text-neutral-800 flex-shrink-0"
                >
                  {uploadingMobile
                    ? 'Subiendo...'
                    : activeSlide.mobileMediaUrl
                      ? 'Cambiar 1:1'
                      : 'Subir 1:1'}
                </button>
              </div>
              {activeSlide.mobileMediaUrl && (
                <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  <span>Versión celular cargada ✓ (probá la vista previa en &ldquo;Celular&rdquo;)</span>
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ mobileMediaUrl: undefined })}
                    className="text-red-600 font-semibold hover:underline ml-2"
                  >
                    Quitar
                  </button>
                </div>
              )}
            </div>

            {/* Collapsible Advanced URL */}
            <div className="pt-1 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setShowAdvancedUrl((v) => !v)}
                className="w-full flex items-center justify-between py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-800"
              >
                <span>Opciones avanzadas (tipo y URL manual)</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showAdvancedUrl ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showAdvancedUrl && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      Tipo de fondo
                    </label>
                    <select
                      value={activeSlide.mediaType}
                      onChange={(e) =>
                        updateActiveSlide({
                          mediaType: e.target.value as HeroMediaType,
                        })
                      }
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    >
                      <option value="video">Video (MP4 / WebM)</option>
                      <option value="image">Imagen (JPG / PNG / WebP)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-600 mb-1">
                      URL directa del archivo (Desktop)
                    </label>
                    <input
                      type="url"
                      required
                      value={activeSlide.mediaUrl}
                      onChange={(e) => updateActiveSlide({ mediaUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-mono text-neutral-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CARD 2: OVERLAY & TEXTOS */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
                  2. Textos, botón y destino
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Apagalo si subiste un arte de Canva que ya trae sus propios textos.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={activeSlide.showTextOverlay}
                onClick={() =>
                  updateActiveSlide({ showTextOverlay: !activeSlide.showTextOverlay })
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                  activeSlide.showTextOverlay ? 'bg-red-600' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    activeSlide.showTextOverlay ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Destino al hacer clic */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Al tocar el banner / botón ir a:
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {SLIDE_CTA_HREF_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => updateActiveSlide({ ctaHref: p.value })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                      activeSlide.ctaHref === p.value
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={activeSlide.ctaHref}
                onChange={(e) => updateActiveSlide({ ctaHref: e.target.value })}
                placeholder="#packs-section o /products/sjcam-c200"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-mono text-neutral-800"
              />
            </div>

            {activeSlide.showTextOverlay && (
              <div className="space-y-4 pt-2 border-t border-neutral-100">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-neutral-700">Título principal</label>
                    <span className="text-[11px] font-mono text-neutral-400">
                      {activeSlide.title.length}/100
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={activeSlide.title}
                    onChange={(e) => updateActiveSlide({ title: e.target.value })}
                    placeholder="Ej: GRABÁ TU VIDA EN POV"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-neutral-700">Subtítulo</label>
                    <span className="text-[11px] font-mono text-neutral-400">
                      {activeSlide.subtitle.length}/180
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    required
                    maxLength={180}
                    value={activeSlide.subtitle}
                    onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                    placeholder="Ej: Cámaras y kits para capturar cada momento"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 resize-none focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-neutral-700">Texto del botón</label>
                    <span className="text-[11px] font-mono text-neutral-400">
                      {activeSlide.ctaLabel.length}/40
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={activeSlide.ctaLabel}
                    onChange={(e) => updateActiveSlide({ ctaLabel: e.target.value })}
                    placeholder="Ej: VER KITS"
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>

                {/* Oscurecimiento */}
                <div className="space-y-2 pt-2 border-t border-neutral-100">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="hero-overlay" className="text-xs font-medium text-neutral-700">
                      Oscurecimiento del fondo ({Math.round(activeSlide.overlayOpacity * 100)}%)
                    </label>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${contrastLabel.color}`}
                    >
                      {contrastLabel.text}
                    </span>
                  </div>

                  <input
                    id="hero-overlay"
                    type="range"
                    min={MIN_OVERLAY_OPACITY}
                    max={MAX_OVERLAY_OPACITY}
                    step={0.05}
                    value={activeSlide.overlayOpacity}
                    onChange={(e) =>
                      updateActiveSlide({ overlayOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-red-600 cursor-pointer"
                  />

                  <div className="grid grid-cols-4 gap-2">
                    {OVERLAY_PRESETS.map((preset) => {
                      const active = Math.abs(activeSlide.overlayOpacity - preset.value) < 0.01;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => updateActiveSlide({ overlayOpacity: preset.value })}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'bg-neutral-900 text-white border-neutral-900'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* CARD 4: MARQUEE / CINTA DE ANUNCIOS */}
          <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
                  4. Cinta de anuncios (Marquee)
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Franja animada en movimiento arriba de la portada.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.marquee.enabled}
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    marquee: { ...prev.marquee, enabled: !prev.marquee.enabled },
                  }))
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                  config.marquee.enabled ? 'bg-red-600' : 'bg-neutral-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    config.marquee.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {config.marquee.enabled && (
              <div className="space-y-4 pt-1">
                {/* Estilo / Color */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Estilo visual
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {MARQUEE_THEME_OPTIONS.map((opt) => {
                      const active = config.marquee.theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              marquee: { ...prev.marquee, theme: opt.id },
                            }))
                          }
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                            active
                              ? 'border-neutral-900 bg-neutral-900 text-white'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 ${opt.swatch}`}
                          />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Velocidad */}
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                    Velocidad de desplazamiento
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {MARQUEE_SPEED_PRESETS.map((preset) => {
                      const active = config.marquee.speedSeconds === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              marquee: { ...prev.marquee, speedSeconds: preset.value },
                            }))
                          }
                          className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-neutral-900 text-white border-neutral-900'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Distancia entre mensajes */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="marquee-gap" className="font-medium text-neutral-700">
                      Distancia entre mensajes
                    </label>
                    <span className="font-mono font-bold text-neutral-900">
                      {config.marquee.itemGapPx} px
                    </span>
                  </div>
                  <input
                    id="marquee-gap"
                    type="range"
                    min={MIN_MARQUEE_GAP}
                    max={MAX_MARQUEE_GAP}
                    step={4}
                    value={config.marquee.itemGapPx}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        marquee: { ...prev.marquee, itemGapPx: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-red-600 cursor-pointer"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {MARQUEE_GAP_PRESETS.map((preset) => {
                      const active = config.marquee.itemGapPx === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              marquee: { ...prev.marquee, itemGapPx: preset.value },
                            }))
                          }
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'bg-neutral-900 text-white border-neutral-900'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mensajes (con emoji individual) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-neutral-700">
                      Mensajes ({config.marquee.messages.length}/{MAX_MARQUEE_MESSAGES})
                    </label>
                    {config.marquee.messages.length < MAX_MARQUEE_MESSAGES && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            marquee: {
                              ...prev.marquee,
                              messages: [
                                ...prev.marquee.messages,
                                { emoji: '✨', text: 'Nuevo anuncio promocional' },
                              ],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Agregar mensaje
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {config.marquee.messages.map((msg, idx) => {
                      const pickerOpen = openEmojiIdx === idx;
                      return (
                        <div key={idx} className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenEmojiIdx(pickerOpen ? null : idx)}
                              title="Elegir emoji para este mensaje"
                              className={`w-10 h-9 rounded-lg border flex items-center justify-center text-sm flex-shrink-0 transition-colors ${
                                pickerOpen
                                  ? 'border-neutral-900 bg-neutral-900 text-white'
                                  : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-700'
                              }`}
                            >
                              {msg.emoji || '∅'}
                            </button>

                            <input
                              type="text"
                              required
                              maxLength={110}
                              value={msg.text}
                              onChange={(e) => {
                                const next = config.marquee.messages.map((item, i) =>
                                  i === idx ? { ...item, text: e.target.value } : item
                                );
                                setConfig((prev) => ({
                                  ...prev,
                                  marquee: { ...prev.marquee, messages: next },
                                }));
                              }}
                              placeholder="Ej: Envío gratis a todo Uruguay"
                              className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                            />

                            {config.marquee.messages.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = config.marquee.messages.filter((_, i) => i !== idx);
                                  setOpenEmojiIdx(null);
                                  setConfig((prev) => ({
                                    ...prev,
                                    marquee: { ...prev.marquee, messages: next },
                                  }));
                                }}
                                className="p-2 rounded-lg border border-neutral-200 text-neutral-400 hover:text-red-600 hover:border-red-200 transition-colors"
                                title="Eliminar mensaje"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {pickerOpen && (
                            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 space-y-2">
                              <div className="flex flex-wrap gap-1.5">
                                {MARQUEE_EMOJI_PRESETS.map((em) => {
                                  const active = msg.emoji === em;
                                  return (
                                    <button
                                      key={em || 'none'}
                                      type="button"
                                      onClick={() => {
                                        const next = config.marquee.messages.map((item, i) =>
                                          i === idx ? { ...item, emoji: em } : item
                                        );
                                        setConfig((prev) => ({
                                          ...prev,
                                          marquee: { ...prev.marquee, messages: next },
                                        }));
                                        setOpenEmojiIdx(null);
                                      }}
                                      className={`h-7 px-2 rounded-md border text-xs font-medium transition-colors ${
                                        active
                                          ? 'bg-neutral-900 text-white border-neutral-900'
                                          : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                                      }`}
                                    >
                                      {em || 'Sin emoji'}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-neutral-500">
                                  O pegá otro emoji:
                                </span>
                                <input
                                  type="text"
                                  maxLength={8}
                                  value={msg.emoji}
                                  onChange={(e) => {
                                    const next = config.marquee.messages.map((item, i) =>
                                      i === idx ? { ...item, emoji: e.target.value } : item
                                    );
                                    setConfig((prev) => ({
                                      ...prev,
                                      marquee: { ...prev.marquee, messages: next },
                                    }));
                                  }}
                                  placeholder="🚀"
                                  className="w-16 text-center rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-neutral-100">
              {isDirty && (
                <button
                  type="button"
                  onClick={handleDiscard}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 text-sm font-medium text-neutral-700 transition-colors"
                >
                  Descartar
                </button>
              )}
              <button
                type="submit"
                disabled={saving || uploading || !isDirty}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 disabled:text-neutral-500 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? 'Publicando...' : 'Guardar y publicar'}
              </button>
            </div>
          </div>
        </form>
      </div>
      )}
    </div>
  );
}
