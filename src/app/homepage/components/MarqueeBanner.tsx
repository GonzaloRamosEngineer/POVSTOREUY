'use client';

import {
  DEFAULT_MARQUEE_CONFIG,
  HeroMarqueeConfig,
  MarqueeTheme,
} from '@/lib/hero/heroConfig';

interface MarqueeBannerProps {
  config?: HeroMarqueeConfig;
  compact?: boolean;
}

const THEME_STYLES: Record<
  MarqueeTheme,
  {
    wrapper: string;
    stripeBg: string;
    text: string;
    accent: string;
  }
> = {
  'dark-red': {
    wrapper: 'bg-neutral-950 border-b border-red-600/60',
    stripeBg:
      'repeating-linear-gradient(-45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 10px, transparent 10px, transparent 20px)',
    text: 'text-neutral-100',
    accent: 'text-red-500',
  },
  'dark-gold': {
    wrapper: 'bg-neutral-950 border-b border-amber-400/70',
    stripeBg:
      'repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 10px, transparent 10px, transparent 20px)',
    text: 'text-white',
    accent: 'text-amber-400',
  },
  'brand-red': {
    wrapper: 'bg-red-600 border-b border-red-700',
    stripeBg:
      'repeating-linear-gradient(-45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 10px, transparent 10px, transparent 20px)',
    text: 'text-white',
    accent: 'text-amber-200',
  },
};

const MarqueeBanner = ({
  config = DEFAULT_MARQUEE_CONFIG,
  compact = false,
}: MarqueeBannerProps) => {
  if (!config.enabled || !config.messages || config.messages.length === 0) {
    return null;
  }

  const theme = THEME_STYLES[config.theme] || THEME_STYLES['dark-red'];
  const items =
    config.messages.length < 3
      ? [...config.messages, ...config.messages, ...config.messages]
      : [...config.messages, ...config.messages];

  const duration = `${config.speedSeconds || 26}s`;
  const gapPx = typeof config.itemGapPx === 'number' ? config.itemGapPx : 40;
  const halfGap = Math.round((compact ? gapPx * 0.55 : gapPx) / 2);

  const renderTrack = (keyPrefix: string, hidden = false) => (
    <div
      className="pov-marquee-track flex shrink-0 items-center whitespace-nowrap"
      style={{ animationDuration: duration }}
      aria-hidden={hidden || undefined}
    >
      {items.map((msg, idx) => (
        <div
          key={`${keyPrefix}-${idx}`}
          className={`inline-flex items-center ${compact ? 'gap-1.5' : 'gap-2'}`}
          style={{ paddingLeft: `${halfGap}px`, paddingRight: `${halfGap}px` }}
        >
          {msg.emoji ? (
            <span
              className={`${compact ? 'text-[10px]' : 'text-xs sm:text-sm'} leading-none flex-shrink-0 ${theme.accent}`}
              aria-hidden="true"
            >
              {msg.emoji}
            </span>
          ) : null}
          <span
            className={`${
              compact ? 'text-[9px]' : 'text-xs sm:text-[13px]'
            } font-bold tracking-wide ${theme.text}`}
          >
            {msg.text}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={`pov-marquee-root relative w-full overflow-hidden select-none ${theme.wrapper}`}
      style={{ backgroundImage: theme.stripeBg }}
      role="region"
      aria-label="Anuncios de la tienda"
    >
      <div className={`flex w-full overflow-hidden ${compact ? 'py-1.5' : 'py-2.5'}`}>
        {renderTrack('track-a', false)}
        {renderTrack('track-b', true)}
      </div>

      <style jsx global>{`
        @keyframes pov-marquee-scroll {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-100%, 0, 0);
          }
        }
        .pov-marquee-track {
          animation-name: pov-marquee-scroll;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform;
        }
        .pov-marquee-root:hover .pov-marquee-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .pov-marquee-track {
            animation-play-state: paused;
          }
        }
      `}</style>
    </div>
  );
};

export default MarqueeBanner;
