'use client';

import { useRef, useState } from 'react';
import { ExternalLink, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import {
  FacebookIcon,
  InstagramIcon,
  SOCIAL_LINKS,
  TikTokIcon,
} from '@/components/ui/SocialIcons';
import {
  DEFAULT_SHOWCASE_CONFIG,
  HomeShowcaseConfig,
  ShowcaseVideoItem,
  parseVideoSource,
} from '@/lib/hero/heroConfig';

interface WatchHowItRecordsSectionProps {
  config?: HomeShowcaseConfig;
  compact?: boolean;
}

const PLACEHOLDER_GRADIENTS = [
  'from-sky-500/80 via-slate-700 to-neutral-950',
  'from-emerald-700/80 via-emerald-900 to-neutral-950',
  'from-amber-700/75 via-stone-700 to-neutral-950',
];

function ShowcaseCard({
  item,
  index,
  compact = false,
}: {
  item: ShowcaseVideoItem;
  index: number;
  compact?: boolean;
}) {
  const source = parseVideoSource(item.sourceUrl);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [ytActive, setYtActive] = useState(false);

  const toggleVideoPlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const gradient = PLACEHOLDER_GRADIENTS[index % PLACEHOLDER_GRADIENTS.length];

  return (
    <article
      className={`relative aspect-[9/16] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-xl flex flex-col justify-between group ${
        compact ? 'w-full' : ''
      }`}
    >
      {/* 1. INSTAGRAM EMBED (recortando barra superior, márgenes laterales y pie "Ver más en Instagram") */}
      {source.kind === 'instagram' && (
        <div className="absolute inset-0 bg-black flex flex-col">
          <div className="relative flex-1 overflow-hidden bg-black">
            <iframe
              src={source.embedUrl}
              title={item.title}
              className="absolute border-0 bg-black"
              style={{
                top: '-68px',
                left: '-16%',
                width: '132%',
                height: 'calc(100% + 275px)',
              }}
              loading="lazy"
              scrolling="no"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
            />
            {/* Escudos invisibles en bordes superior/inferior para evitar el tooltip de perfil de Instagram */}
            <div className="absolute inset-x-0 top-0 h-5 z-10" />
            <div className="absolute inset-x-0 bottom-0 h-10 z-10" />
          </div>
          {/* Barra inferior propia con título y subtítulo */}
          <div className="relative z-20 bg-neutral-950/95 border-t border-white/10 px-4 py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-white truncate">{item.title}</h3>
              {item.subtitle && (
                <p className="text-[11px] text-neutral-400 truncate mt-0.5">{item.subtitle}</p>
              )}
            </div>
            <a
              href={source.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Abrir en Instagram"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors flex-shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* 2. YOUTUBE SHORTS / VIDEO */}
      {source.kind === 'youtube' && (
        <div className="absolute inset-0 bg-black">
          {ytActive ? (
            <iframe
              src={source.embedUrl}
              title={item.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setYtActive(true)}
              className="relative w-full h-full text-left cursor-pointer"
              aria-label={`Reproducir ${item.title}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.posterUrl || source.thumbnailUrl}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/20" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-14 h-14 rounded-full bg-white text-neutral-950 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </span>
              </div>
            </button>
          )}
        </div>
      )}

      {/* 3. VIDEO MP4 / WEBM DIRECTO */}
      {source.kind === 'video' && (
        <div
          className="absolute inset-0 bg-black cursor-pointer"
          onClick={toggleVideoPlay}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleVideoPlay();
            }
          }}
        >
          <video
            ref={videoRef}
            src={source.url}
            poster={item.posterUrl}
            playsInline
            loop
            preload="metadata"
            onEnded={() => setIsPlaying(false)}
            className="w-full h-full object-cover"
          />

          <div
            className={`absolute inset-0 transition-opacity duration-300 pointer-events-none bg-gradient-to-t from-black/85 via-black/15 to-black/20 ${
              isPlaying ? 'opacity-60' : 'opacity-100'
            }`}
          />

          {/* Botón play / pause central */}
          <div
            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 pointer-events-none ${
              isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
            }`}
          >
            <span className="w-14 h-14 rounded-full bg-white/95 text-neutral-950 flex items-center justify-center shadow-2xl group-hover:scale-105 transition-transform">
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </span>
          </div>

          {isPlaying && (
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
              className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      )}

      {/* 4. PLACEHOLDER ELEGANTE (cuando todavía no cargaron link) */}
      {source.kind === 'empty' && (
        <div
          className={`absolute inset-0 bg-gradient-to-b ${gradient} flex items-center justify-center`}
        >
          <div className="w-14 h-14 rounded-full bg-white/90 text-neutral-900 flex items-center justify-center shadow-xl">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/15 pointer-events-none" />
        </div>
      )}

      {/* Badge de duración arriba a la derecha (si no es iframe IG con UI propia) */}
      {item.duration && source.kind !== 'instagram' && (
        <span className="absolute top-3 right-3 z-20 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px] font-mono font-semibold backdrop-blur-sm pointer-events-none">
          {item.duration}
        </span>
      )}

      {/* Título y subtítulo abajo a la izquierda (para video / youtube / empty) */}
      {source.kind !== 'instagram' && !ytActive && (
        <div className="relative z-10 mt-auto p-4 sm:p-5 text-left pointer-events-none">
          <h3 className="text-base sm:text-lg font-extrabold text-white leading-tight drop-shadow">
            {item.title}
          </h3>
          {item.subtitle && (
            <p className="text-xs text-neutral-300 mt-1 leading-snug drop-shadow line-clamp-2">
              {item.subtitle}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export default function WatchHowItRecordsSection({
  config = DEFAULT_SHOWCASE_CONFIG,
  compact = false,
}: WatchHowItRecordsSectionProps) {
  if (!config.enabled || !config.items || config.items.length === 0) {
    return null;
  }

  const titleParts = (config.title || 'Mirá cómo graba').trim().split(' ');
  const titleAccent = titleParts.length > 1 ? titleParts.pop() : '';
  const titlePrefix = titleParts.join(' ');

  return (
    <section
      className={`w-full bg-[#111318] text-white ${
        compact
          ? 'rounded-xl p-4 sm:p-5'
          : 'py-12 sm:py-16 mt-6 mb-0 border-b border-white/10'
      }`}
    >
      <div className={compact ? '' : 'max-w-6xl mx-auto px-4'}>
        <div className={compact ? 'mb-4' : 'mb-7 sm:mb-9'}>
          <div className="flex items-center justify-between gap-3">
            <h2
              className={`${
                compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl md:text-[26px]'
              } font-heading font-black tracking-tight uppercase text-white leading-none flex-shrink-0`}
            >
              {titlePrefix}
              {titleAccent && (
                <>
                  {' '}
                  <span className="italic text-red-500">{titleAccent}</span>
                </>
              )}
            </h2>

            {!compact && (
              <>
                <div className="hidden sm:block flex-1 h-px bg-white/10 mx-2" />
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <a
                    href={SOCIAL_LINKS.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Instagram (@povstore.uy)"
                    aria-label="Instagram de POV Store Uruguay"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/15 hover:border-transparent hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-500 hover:to-purple-600 text-xs font-bold text-neutral-200 hover:text-white transition-all"
                  >
                    <InstagramIcon className="w-3.5 h-3.5" />
                    <span className="hidden xs:inline sm:inline">@povstore.uy</span>
                  </a>
                  <a
                    href={SOCIAL_LINKS.tiktok.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="TikTok (@povstore.uy)"
                    aria-label="TikTok de POV Store Uruguay"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/5 border border-white/15 hover:border-white/40 hover:bg-black text-neutral-200 hover:text-white transition-all"
                  >
                    <TikTokIcon className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={SOCIAL_LINKS.facebook.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Facebook (POVStoreuy)"
                    aria-label="Facebook de POV Store Uruguay"
                    className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/5 border border-white/15 hover:border-transparent hover:bg-[#1877F2] text-neutral-200 hover:text-white transition-all"
                  >
                    <FacebookIcon className="w-3.5 h-3.5" />
                  </a>
                </div>
              </>
            )}
          </div>
          {config.subtitle && (
            <p
              className={`${
                compact ? 'text-xs' : 'text-xs sm:text-sm'
              } text-neutral-400 mt-2`}
            >
              {config.subtitle}
            </p>
          )}
        </div>

        {/* Carrusel horizontal en mobile y grilla de 3 columnas en desktop */}
        <div
          className={
            compact
              ? 'grid grid-cols-3 gap-3'
              : 'flex md:grid md:grid-cols-3 overflow-x-auto md:overflow-visible gap-4 lg:gap-6 pb-2 md:pb-0 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          }
        >
          {config.items.map((item, idx) => (
            <div
              key={item.id || idx}
              className={
                compact ? 'w-full' : 'flex-shrink-0 w-[250px] sm:w-[270px] md:w-auto snap-start'
              }
            >
              <ShowcaseCard item={item} index={idx} compact={compact} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
