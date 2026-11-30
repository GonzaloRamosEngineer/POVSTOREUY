'use client';

import Link from 'next/link';
import { Camera } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import { useCampaign } from '@/components/campaign/CampaignProvider';
import {
  ActivityCardColor,
  DEFAULT_ACTIVITIES_CONFIG,
  HomeActivitiesConfig,
} from '@/lib/hero/heroConfig';

export const ACTIVITY_COLOR_STYLES: Record<
  ActivityCardColor,
  { bar: string; placeholder: string; swatch: string; label: string }
> = {
  charcoal: {
    bar: 'bg-[#181B22] group-hover:bg-[#0D0F14]',
    placeholder: 'from-neutral-800 via-neutral-900 to-black',
    swatch: '#181B22',
    label: 'Carbón POV',
  },
  red: {
    bar: 'bg-red-600 group-hover:bg-red-700',
    placeholder: 'from-red-900/90 via-neutral-900 to-black',
    swatch: '#DC2626',
    label: 'Rojo POV',
  },
  forest: {
    bar: 'bg-[#2D6A4F] group-hover:bg-[#22543E]',
    placeholder: 'from-emerald-900/90 via-neutral-900 to-black',
    swatch: '#2D6A4F',
    label: 'Verde montaña',
  },
  ocean: {
    bar: 'bg-[#1D4E89] group-hover:bg-[#163D6B]',
    placeholder: 'from-sky-900/90 via-slate-900 to-black',
    swatch: '#1D4E89',
    label: 'Azul agua',
  },
  amber: {
    bar: 'bg-[#9A4D1C] group-hover:bg-[#7D3D15]',
    placeholder: 'from-amber-900/90 via-stone-900 to-black',
    swatch: '#9A4D1C',
    label: 'Terracota',
  },
  slate: {
    bar: 'bg-[#334155] group-hover:bg-[#243041]',
    placeholder: 'from-slate-800 via-slate-900 to-black',
    swatch: '#334155',
    label: 'Azul acero',
  },
};

interface ActivitiesSectionProps {
  config?: HomeActivitiesConfig;
  compact?: boolean;
}

export default function ActivitiesSection({
  config = DEFAULT_ACTIVITIES_CONFIG,
  compact = false,
}: ActivitiesSectionProps) {
  if (!config?.enabled || !config.items || config.items.length === 0) {
    return null;
  }

  const { preset: campaignPreset } = useCampaign();

  const count = config.items.length;
  const gridColsClass = compact
    ? count <= 4
      ? 'grid-cols-2 sm:grid-cols-4 gap-2.5'
      : 'grid-cols-2 sm:grid-cols-3 gap-2.5'
    : count === 1
    ? 'grid-cols-1 max-w-xs'
    : count === 2
    ? 'grid-cols-2 max-w-2xl'
    : count === 3
    ? 'grid-cols-2 md:grid-cols-3'
    : count === 4
    ? 'grid-cols-2 md:grid-cols-4'
    : count === 5
    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';

  return (
    <section
      className={
        compact
          ? 'w-full'
          : 'w-full pt-8 sm:pt-11 pb-2 sm:pb-4 px-4 max-w-6xl mx-auto'
      }
    >
      {/* Encabezado */}
      <div className={compact ? 'mb-3' : 'mb-5 sm:mb-6'}>
        {config.eyebrow && (
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`w-5 h-0.5 rounded-full ${campaignPreset.accentBgClass}`}
              aria-hidden="true"
            />
            <span
              className={`text-[11px] font-extrabold uppercase tracking-[0.14em] ${campaignPreset.accentTextClass}`}
            >
              {config.eyebrow}
            </span>
          </div>
        )}
        <h2
          className={`${
            compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-[28px]'
          } font-heading font-black tracking-tight text-neutral-900 leading-tight`}
        >
          {config.title}
        </h2>
        {config.subtitle && (
          <p
            className={`${
              compact ? 'text-xs' : 'text-xs sm:text-sm'
            } text-neutral-500 mt-1`}
          >
            {config.subtitle}
          </p>
        )}
      </div>

      {/* Grilla de actividades */}
      <div className={`grid ${gridColsClass} gap-3 sm:gap-4`}>
        {config.items.map((item) => {
          const style = ACTIVITY_COLOR_STYLES[item.color] || ACTIVITY_COLOR_STYLES.charcoal;
          const cardContent = (
            <>
              <div className="relative aspect-square w-full overflow-hidden bg-neutral-900">
                {item.imageUrl ? (
                  <AppImage
                    src={item.imageUrl}
                    alt={item.label}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                ) : (
                  <div
                    className={`w-full h-full bg-gradient-to-br ${style.placeholder} flex flex-col items-center justify-center text-white/40 gap-1.5`}
                  >
                    <Camera className={compact ? 'w-5 h-5' : 'w-7 h-7'} />
                    {!compact && (
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50">
                        Subir foto
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div
                className={`${style.bar} px-2 sm:px-3 ${
                  compact
                    ? 'py-2 min-h-[34px] text-[10px]'
                    : 'py-2.5 sm:py-3 min-h-[42px] sm:min-h-[44px] text-[10.5px] sm:text-xs'
                } text-white font-extrabold uppercase tracking-wide leading-tight flex items-center justify-center gap-1 text-center transition-colors`}
              >
                <span className="line-clamp-2">{item.label}</span>
                <span
                  aria-hidden="true"
                  className="inline-block flex-shrink-0 group-hover:translate-x-0.5 transition-transform"
                >
                  →
                </span>
              </div>
            </>
          );

          const cardClass =
            'group rounded-2xl overflow-hidden bg-white border border-neutral-200/70 shadow-[0_2px_12px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_26px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col';

          if (compact) {
            return (
              <div key={item.id} className={cardClass}>
                {cardContent}
              </div>
            );
          }

          return (
            <Link key={item.id} href={item.href || '#packs-section'} className={cardClass}>
              {cardContent}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
