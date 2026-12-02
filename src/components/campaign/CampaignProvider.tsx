'use client';

import React, { createContext, useContext, useMemo } from 'react';
import {
  CAMPAIGN_PRESETS,
  CampaignPresetMeta,
  DEFAULT_CAMPAIGN_CONFIG,
  HomeCampaignConfig,
  getActiveCampaignPreset,
  isCampaignActive,
} from '@/lib/hero/heroConfig';

interface CampaignContextValue {
  campaign: HomeCampaignConfig;
  active: boolean;
  preset: CampaignPresetMeta;
}

const CampaignContext = createContext<CampaignContextValue>({
  campaign: DEFAULT_CAMPAIGN_CONFIG,
  active: false,
  preset: CAMPAIGN_PRESETS.default,
});

export function CampaignProvider({
  campaign = DEFAULT_CAMPAIGN_CONFIG,
  children,
}: {
  campaign?: HomeCampaignConfig;
  children: React.ReactNode;
}) {
  const value = useMemo<CampaignContextValue>(() => {
    const active = isCampaignActive(campaign);
    const preset = getActiveCampaignPreset(campaign);
    return { campaign, active, preset };
  }, [campaign]);

  return (
    <CampaignContext.Provider value={value}>{children}</CampaignContext.Provider>
  );
}

export function useCampaign(): CampaignContextValue {
  return useContext(CampaignContext);
}

/**
 * Isotipo oficial de POV Store (lente/REC concéntrico) en SVG vectorial.
 * Toma automáticamente el color del modo de campaña activo (rojo en Base POV,
 * dorado en Black Friday, azul eléctrico en Cyber, naranja en Verano, rojo+dorado en Navidad).
 */
export function PovLogoMark({
  className = 'w-9 h-9',
  presetOverride,
}: {
  className?: string;
  presetOverride?: CampaignPresetMeta;
}) {
  const ctx = useCampaign();
  const preset = presetOverride || ctx.preset;
  const isNavidad = preset.id === 'navidad';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Aro exterior del lente */}
      <circle
        cx="32"
        cy="32"
        r="24"
        stroke={isNavidad ? '#F5B82E' : preset.accentHex}
        strokeWidth="10"
      />
      {/* Aro interior sutil en Navidad para reforzar rojo+dorado */}
      {isNavidad && (
        <circle cx="32" cy="32" r="20" stroke="#B91C1C" strokeWidth="4" />
      )}
      {/* Punto central REC */}
      <circle cx="32" cy="32" r="9.5" fill={preset.accentHex} />
    </svg>
  );
}

/**
 * Sello / moñete scalloped de descuento para campañas activas (ej. Black Friday, Navidad).
 * En modo Base POV (`default`) no se renderiza, manteniendo las fotos 100% limpias.
 */
export function CampaignDiscountSeal({
  discountPercent,
  presetOverride,
  size = 'sm',
}: {
  discountPercent: number;
  presetOverride?: CampaignPresetMeta;
  size?: 'sm' | 'md';
}) {
  const ctx = useCampaign();
  const preset = presetOverride || ctx.preset;

  if (discountPercent < 5) return null;

  const dims = size === 'md' ? 'w-14 h-14' : 'w-11 h-11 sm:w-12 sm:h-12';
  const numCls = size === 'md' ? 'text-[14px]' : 'text-[11px] sm:text-xs';
  const offCls = size === 'md' ? 'text-[9px]' : 'text-[8px]';
  const isNavidad = preset.id === 'navidad';

  return (
    <div
      className={`pov-seal-breathe relative ${dims} flex items-center justify-center select-none pointer-events-none drop-shadow-md`}
      aria-label={`${discountPercent}% de descuento`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        <path
          d="M50 3 L58 12 L70 7 L73 19 L86 19 L84 31 L95 37 L88 48 L96 58 L85 65 L89 77 L77 79 L75 91 L63 87 L56 97 L46 89 L36 96 L31 85 L19 88 L19 75 L7 72 L13 61 L4 52 L13 43 L8 31 L20 27 L21 15 L33 17 L39 6 L50 12 Z"
          fill={preset.sealBg}
          stroke={preset.sealBorder}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Destello diagonal metálico (shimmer) */}
      <span
        aria-hidden="true"
        className="absolute inset-1 rounded-full overflow-hidden pointer-events-none"
      >
        <span className="pov-seal-shimmer absolute -inset-y-2 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      </span>

      {/* Chispita dorada sutil en modo Navideño */}
      {isNavidad && (
        <span
          aria-hidden="true"
          className="pov-seal-sparkle absolute -top-1 -right-0.5 z-20 text-[11px] leading-none text-amber-300 drop-shadow"
        >
          ✦
        </span>
      )}

      <div
        className="relative z-10 flex flex-col items-center justify-center leading-none -rotate-6"
        style={{ color: preset.sealText }}
      >
        <span className={`${numCls} font-black tracking-tight`}>
          {discountPercent}%
        </span>
        <span className={`${offCls} font-extrabold uppercase tracking-wider mt-0.5`}>
          OFF
        </span>
      </div>
    </div>
  );
}
