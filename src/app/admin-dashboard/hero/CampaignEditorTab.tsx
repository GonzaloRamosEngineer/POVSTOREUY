'use client';

import Link from 'next/link';
import { Calendar, Check, ExternalLink, Palette, Sparkles } from 'lucide-react';
import {
  CampaignDiscountSeal,
  PovLogoMark,
} from '@/components/campaign/CampaignProvider';
import {
  CAMPAIGN_PRESETS,
  CampaignPresetId,
  DEFAULT_CAMPAIGN_CONFIG,
  HomeCampaignConfig,
  MarqueeTheme,
  VALID_CAMPAIGN_PRESETS,
  isCampaignActive,
} from '@/lib/hero/heroConfig';

interface CampaignEditorTabProps {
  campaign: HomeCampaignConfig;
  onChange: (next: HomeCampaignConfig) => void;
  onSyncMarqueeTheme?: (theme: MarqueeTheme) => void;
}

export default function CampaignEditorTab({
  campaign,
  onChange,
  onSyncMarqueeTheme,
}: CampaignEditorTabProps) {
  const safeCampaign = campaign || DEFAULT_CAMPAIGN_CONFIG;
  const currentPreset = CAMPAIGN_PRESETS[safeCampaign.preset] || CAMPAIGN_PRESETS.default;
  const active = isCampaignActive(safeCampaign);

  const selectPreset = (presetId: CampaignPresetId) => {
    const meta = CAMPAIGN_PRESETS[presetId];
    onChange({
      ...safeCampaign,
      preset: presetId,
      badgeText: meta.defaultBadge,
      pageTitle: meta.defaultTitle,
      pageSubtitle: meta.defaultSubtitle,
    });
    if (onSyncMarqueeTheme) {
      onSyncMarqueeTheme(meta.suggestedMarqueeTheme);
    }
  };

  const updateField = <K extends keyof HomeCampaignConfig>(
    key: K,
    value: HomeCampaignConfig[K]
  ) => {
    onChange({ ...safeCampaign, [key]: value });
  };

  return (
    <div className="space-y-6">
      {/* VISTA PREVIA EN VIVO DEL MODO */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-red-600" />
            <span className="text-sm font-semibold text-neutral-900">
              Vista previa en vivo — Modo activo:{' '}
              <strong className="text-neutral-900">{currentPreset.name}</strong>
            </span>
          </div>
          <Link
            href="/ofertas"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            <span>Abrir página /ofertas</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-5 bg-[#F6F7F9] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Mini preview Header */}
          <div className="lg:col-span-7 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Cómo se ve en el Header
            </p>
            <div className="rounded-xl bg-black px-4 py-3 flex items-center justify-between border border-white/10 shadow-md">
              <div className="flex items-center gap-2.5">
                <PovLogoMark className="w-7 h-7" presetOverride={currentPreset} />
                <div className="flex flex-col leading-none">
                  <span className="text-sm font-black text-white">POV Store</span>
                  <span className="text-[8px] font-bold text-neutral-400 tracking-widest uppercase">
                    URUGUAY
                  </span>
                </div>
                {active && safeCampaign.showHeaderBadge && safeCampaign.badgeText && (
                  <span
                    className={`ml-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider -rotate-2 ${currentPreset.badgeClass}`}
                  >
                    {safeCampaign.badgeText}
                  </span>
                )}
              </div>

              {active && safeCampaign.showNavLink && (
                <span className={`text-[11px] font-black uppercase ${currentPreset.navLinkClass}`}>
                  {safeCampaign.badgeText || 'OFERTAS'}
                </span>
              )}
            </div>

            <p className="text-xs text-neutral-500">
              Al seleccionar un modo también se sincroniza el color del <strong>Marquee superior</strong> y el borde del <strong>Footer</strong>. Podés volver a <strong>Base POV</strong> en 1 clic cuando termine la campaña.
            </p>
          </div>

          {/* Mini preview Product Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-56 bg-white rounded-2xl border border-neutral-200 shadow-sm p-3 space-y-2.5">
              <div className="relative aspect-square rounded-xl bg-neutral-100 flex items-center justify-center overflow-hidden">
                <span className="text-xs font-bold text-neutral-400">Foto del Kit</span>
                {active && safeCampaign.showProductSeal && (
                  <div className="absolute top-1.5 left-1.5">
                    <CampaignDiscountSeal
                      discountPercent={20}
                      presetOverride={currentPreset}
                      size="sm"
                    />
                  </div>
                )}
              </div>
              <div className="text-center space-y-1">
                <p className="text-xs font-extrabold text-neutral-900">Kit Moto/Bici Pro</p>
                <p className="text-[10px] font-mono text-neutral-400 line-through">$U 14.990</p>
                <p className="text-base font-mono font-black text-neutral-900 leading-none">
                  $U 11.990
                </p>
                <span className="inline-block text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                  Ahorrás $U 3.000
                </span>
              </div>
              <div
                className={`w-full h-8 rounded-xl text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center ${currentPreset.ctaClass}`}
              >
                Agregar
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SELECTOR DE PRESETS EN 1 CLIC */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-red-600" />
          <h3 className="text-sm font-bold text-neutral-900">
            Elegí el modo de la tienda (1 clic)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {VALID_CAMPAIGN_PRESETS.map((presetId) => {
            const meta = CAMPAIGN_PRESETS[presetId];
            const selected = safeCampaign.preset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => selectPreset(presetId)}
                className={`text-left p-4 rounded-xl border-2 transition-all ${
                  selected
                    ? 'border-neutral-900 bg-neutral-50 shadow-sm'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: meta.swatches[0] }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: meta.swatches[1] }}
                    />
                  </div>
                  {selected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-900 text-white text-[10px] font-bold">
                      <Check className="w-3 h-3" /> Activo
                    </span>
                  )}
                </div>
                <p className="text-sm font-extrabold text-neutral-900">{meta.name}</p>
                <p className="text-xs text-neutral-500 mt-0.5 leading-snug">{meta.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* PERSONALIZACIÓN DE TEXTOS, SWITCHES Y FECHA DE FIN */}
      {safeCampaign.preset !== 'default' && (
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-5">
          <h3 className="text-sm font-bold text-neutral-900">
            Ajustes de la campaña activa
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Texto del badge (Header y Menú)
              </label>
              <input
                type="text"
                value={safeCampaign.badgeText}
                onChange={(e) => updateField('badgeText', e.target.value)}
                maxLength={24}
                placeholder="BLACK FRIDAY"
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 mb-1">
                <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                <span>Fecha de fin (opcional — se desactiva sola al vencer)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={safeCampaign.endsAt || ''}
                  onChange={(e) => updateField('endsAt', e.target.value || undefined)}
                  className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                />
                {safeCampaign.endsAt && (
                  <button
                    type="button"
                    onClick={() => updateField('endsAt', undefined)}
                    className="px-3 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 border border-neutral-200 rounded-xl"
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Título de la página /ofertas
              </label>
              <input
                type="text"
                value={safeCampaign.pageTitle}
                onChange={(e) => updateField('pageTitle', e.target.value)}
                maxLength={60}
                placeholder="Black Friday POV"
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Subtítulo de /ofertas
              </label>
              <input
                type="text"
                value={safeCampaign.pageSubtitle}
                onChange={(e) => updateField('pageSubtitle', e.target.value)}
                maxLength={160}
                placeholder="Descuentos exclusivos por tiempo limitado."
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/70 cursor-pointer">
              <input
                type="checkbox"
                checked={safeCampaign.showHeaderBadge}
                onChange={(e) => updateField('showHeaderBadge', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
              <div>
                <span className="block text-xs font-bold text-neutral-900">
                  Badge junto al logo
                </span>
                <span className="block text-[11px] text-neutral-500">
                  Muestra el sello al lado de POV Store.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/70 cursor-pointer">
              <input
                type="checkbox"
                checked={safeCampaign.showProductSeal}
                onChange={(e) => updateField('showProductSeal', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
              <div>
                <span className="block text-xs font-bold text-neutral-900">
                  Moñete en productos
                </span>
                <span className="block text-[11px] text-neutral-500">
                  Sello % OFF en productos con descuento.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200/70 cursor-pointer">
              <input
                type="checkbox"
                checked={safeCampaign.showNavLink}
                onChange={(e) => updateField('showNavLink', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
              <div>
                <span className="block text-xs font-bold text-neutral-900">
                  Link en el menú
                </span>
                <span className="block text-[11px] text-neutral-500">
                  Acceso directo a /ofertas en la navbar.
                </span>
              </div>
            </label>
          </div>
        </div>
      )}

      {/* CONTROL DE ALERTA "ÚLTIMAS X" (SIEMPRE VISIBLE) */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-neutral-900">
            Etiqueta de stock bajo (&quot;Últimas X&quot;)
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Controlá si querés mostrar el cartelito rojo de urgencia en las tarjetas de kits y productos.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 cursor-pointer">
            <input
              type="checkbox"
              checked={safeCampaign.showLowStockBadge !== false}
              onChange={(e) => updateField('showLowStockBadge', e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
            />
            <div>
              <span className="block text-xs font-bold text-neutral-900">
                Mostrar alerta &quot;Últimas X&quot;
              </span>
              <span className="block text-[11px] text-neutral-500">
                Destildalo si preferís no mostrar el contador de stock bajo en la tienda.
              </span>
            </div>
          </label>

          <div className={safeCampaign.showLowStockBadge === false ? 'opacity-50 pointer-events-none' : ''}>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Mostrar cuando queden igual o menos de:
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={20}
                value={safeCampaign.lowStockThreshold ?? 5}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  updateField(
                    'lowStockThreshold',
                    Number.isFinite(n) ? Math.min(20, Math.max(1, Math.round(n))) : 5
                  );
                }}
                className="w-24 px-3 py-2 text-sm font-mono font-bold border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
              />
              <span className="text-xs text-neutral-500">unidades en stock</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
