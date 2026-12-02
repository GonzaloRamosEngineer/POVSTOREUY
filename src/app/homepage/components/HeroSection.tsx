'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  MessageCircle,
  Truck,
} from 'lucide-react';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_HERO_SLIDE,
  HERO_TRUST_ITEMS,
  HeroConfig,
  HeroSlide,
  HeroTrustItem,
} from '@/lib/hero/heroConfig';
import { useCampaign } from '@/components/campaign/CampaignProvider';

interface HeroSectionProps {
  onCtaClick: () => void;
  heroConfig?: HeroConfig;
  basicStock?: number;
  proStock?: number;
}

function TrustIcon({
  id,
  accentClass = 'text-red-600',
}: {
  id: HeroTrustItem['id'];
  accentClass?: string;
}) {
  const cls = `w-5 h-5 ${accentClass}`;
  switch (id) {
    case 'shipping':
      return <Truck className={cls} />;
    case 'mercadopago':
      return <CreditCard className={cls} />;
    case 'transfer':
      return <Landmark className={cls} />;
    case 'whatsapp':
      return <MessageCircle className={cls} />;
  }
}

function SlideMedia({
  slide,
  isMobile,
  priority = false,
}: {
  slide: HeroSlide;
  isMobile: boolean;
  priority?: boolean;
}) {
  const url = (isMobile && slide.mobileMediaUrl) || slide.mediaUrl;
  const isVideo =
    slide.mediaType === 'video' &&
    !(isMobile && slide.mobileMediaUrl && /\.(jpe?g|png|webp)(\?|$)/i.test(slide.mobileMediaUrl));
  const isWebm = url.toLowerCase().split('?')[0].endsWith('.webm');

  const fitClass =
    slide.mediaFit === 'contain' ? 'object-contain bg-[#0B0C10]' : 'object-cover';
  const posClass =
    slide.mediaPosition === 'top'
      ? 'object-top'
      : slide.mediaPosition === 'bottom'
      ? 'object-bottom'
      : 'object-center';

  if (isVideo) {
    return (
      <video
        key={url}
        autoPlay
        loop
        muted
        playsInline
        className={`w-full h-full ${fitClass} ${posClass}`}
      >
        <source src={url} type={isWebm ? 'video/webm' : 'video/mp4'} />
      </video>
    );
  }

  return (
    <Image
      src={url}
      alt={slide.title || 'Banner POV Store Uruguay'}
      fill
      priority={priority}
      sizes={isMobile ? '100vw' : '(max-width: 1280px) 92vw, 1260px'}
      className={`${fitClass} ${posClass}`}
    />
  );
}

const HeroSection = ({
  onCtaClick,
  heroConfig = DEFAULT_HERO_CONFIG,
}: HeroSectionProps) => {
  const { preset: campaignPreset } = useCampaign();
  const slides =
    heroConfig.slides && heroConfig.slides.length > 0
      ? heroConfig.slides
      : [DEFAULT_HERO_SLIDE];

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const trustTotal = HERO_TRUST_ITEMS.length;
  // Track circular infinito con 2 clones a cada lado para mantener el peek simétrico al dar la vuelta
  const extendedTrustItems = [
    HERO_TRUST_ITEMS[trustTotal - 2],
    HERO_TRUST_ITEMS[trustTotal - 1],
    ...HERO_TRUST_ITEMS,
    HERO_TRUST_ITEMS[0],
    HERO_TRUST_ITEMS[1],
  ];
  const [trustTrackIdx, setTrustTrackIdx] = useState(2);
  const [trustAnimate, setTrustAnimate] = useState(true);
  const [trustPaused, setTrustPaused] = useState(false);
  const trustTouchStartX = useRef<number | null>(null);

  const trustIdx = ((trustTrackIdx - 2) % trustTotal + trustTotal) % trustTotal;

  const goTrustPrev = () => {
    setTrustAnimate(true);
    setTrustTrackIdx((prev) => (prev <= 1 ? prev : prev - 1));
  };
  const goTrustNext = () => {
    setTrustAnimate(true);
    setTrustTrackIdx((prev) => (prev >= trustTotal + 2 ? prev : prev + 1));
  };
  const goTrustTo = (realIdx: number) => {
    setTrustAnimate(true);
    setTrustTrackIdx(realIdx + 2);
  };

  const handleTrustTransitionEnd = () => {
    if (trustTrackIdx >= trustTotal + 2) {
      setTrustAnimate(false);
      setTrustTrackIdx(2);
    } else if (trustTrackIdx <= 1) {
      setTrustAnimate(false);
      setTrustTrackIdx(trustTotal + 1);
    }
  };

  useEffect(() => {
    if (trustPaused) return;
    const id = setInterval(() => {
      setTrustAnimate(true);
      setTrustTrackIdx((prev) => (prev >= trustTotal + 2 ? 2 : prev + 1));
    }, 3500);
    return () => clearInterval(id);
  }, [trustPaused, trustTotal]);

  const safeIdx = activeIdx >= slides.length ? 0 : activeIdx;
  const total = slides.length;
  const hasMultiple = total > 1;

  const goPrev = () => setActiveIdx((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % total);

  useEffect(() => {
    if (!hasMultiple || paused) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 6500);
    return () => clearInterval(id);
  }, [hasMultiple, paused, total]);

  const currentSlide = slides[safeIdx];
  const prevSlide = slides[(safeIdx - 1 + total) % total];
  const nextSlide = slides[(safeIdx + 1) % total];

  const renderSlideContent = (slide: HeroSlide, isMobile: boolean) => {
    const inner = (
      <>
        <div className="absolute inset-0 z-0">
          <SlideMedia slide={slide} isMobile={isMobile} priority />
          {slide.showTextOverlay && (
            <div
              className="absolute inset-0 bg-black"
              style={{ opacity: slide.overlayOpacity }}
            />
          )}
        </div>

        {slide.showTextOverlay && (
          <div className="relative z-10 h-full flex flex-col items-center justify-center px-6 text-center max-w-4xl mx-auto">
            {slide.title && (
              <h1
                className={`${
                  isMobile
                    ? 'text-3xl sm:text-4xl mb-3'
                    : 'text-4xl lg:text-6xl mb-4'
                } font-black italic text-white uppercase tracking-tighter drop-shadow-2xl leading-[1.08]`}
              >
                {slide.title}
              </h1>
            )}

            {slide.subtitle && (
              <p
                className={`${
                  isMobile ? 'text-sm mb-6' : 'text-base lg:text-lg mb-7'
                } text-gray-200 max-w-xl mx-auto font-medium drop-shadow-md`}
              >
                {slide.subtitle}
              </p>
            )}

            {slide.ctaLabel &&
              (slide.ctaHref === '#packs-section' ? (
                <button
                  type="button"
                  onClick={onCtaClick}
                  className="bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm px-8 py-3.5 rounded-full uppercase tracking-widest transition-all hover:scale-105 shadow-[0_10px_28px_rgba(220,38,38,0.45)]"
                >
                  {slide.ctaLabel}
                </button>
              ) : (
                <Link
                  href={slide.ctaHref}
                  className="bg-red-600 hover:bg-red-700 text-white font-black text-xs sm:text-sm px-8 py-3.5 rounded-full uppercase tracking-widest transition-all hover:scale-105 shadow-[0_10px_28px_rgba(220,38,38,0.45)]"
                >
                  {slide.ctaLabel}
                </Link>
              ))}
          </div>
        )}
      </>
    );

    if (!slide.showTextOverlay && slide.ctaHref) {
      if (slide.ctaHref === '#packs-section') {
        return (
          <button
            type="button"
            onClick={onCtaClick}
            className="relative block w-full h-full text-left cursor-pointer"
            aria-label={slide.title || 'Ver promoción'}
          >
            {inner}
          </button>
        );
      }
      return (
        <Link
          href={slide.ctaHref}
          className="relative block w-full h-full"
          aria-label={slide.title || 'Ver promoción'}
        >
          {inner}
        </Link>
      );
    }

    return <div className="relative w-full h-full">{inner}</div>;
  };

  return (
    <section
      className="relative w-full bg-[#0B0C10] overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* ==================== DESKTOP HERO (Peek Carousel) ==================== */}
      <div className="hidden md:block pt-5 pb-4">
        <div className="relative flex items-center justify-center">
          {/* Left Peek */}
          {hasMultiple && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Banner anterior"
              className="hidden xl:block relative w-[90px] h-[380px] lg:h-[410px] mr-4 rounded-r-2xl overflow-hidden opacity-45 hover:opacity-70 transition-opacity flex-shrink-0 cursor-pointer"
            >
              <SlideMedia slide={prevSlide} isMobile={false} />
            </button>
          )}

          {/* Main Active Desktop Slide */}
          <div className="relative w-full max-w-[1260px] mx-auto px-4 xl:px-0">
            <div
              className={`relative w-full h-[380px] lg:h-[410px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 ${
                currentSlide.mediaFit === 'contain' ? 'bg-black' : 'bg-neutral-900'
              }`}
            >
              {renderSlideContent(currentSlide, false)}
            </div>

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Slide anterior"
                  className="absolute left-2 xl:-left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-neutral-900 hover:bg-neutral-100 shadow-lg flex items-center justify-center transition-transform hover:scale-105"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Slide siguiente"
                  className="absolute right-2 xl:-right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-neutral-900 hover:bg-neutral-100 shadow-lg flex items-center justify-center transition-transform hover:scale-105"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Right Peek */}
          {hasMultiple && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner siguiente"
              className="hidden xl:block relative w-[90px] h-[380px] lg:h-[410px] ml-4 rounded-l-2xl overflow-hidden opacity-45 hover:opacity-70 transition-opacity flex-shrink-0 cursor-pointer"
            >
              <SlideMedia slide={nextSlide} isMobile={false} />
            </button>
          )}
        </div>

        {/* Dots Desktop */}
        {hasMultiple && (
          <div className="flex items-center justify-center gap-2 mt-3.5">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Ir al banner ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIdx ? 'w-6 bg-red-600' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* ==================== MOBILE HERO (Square 1:1 Creative) ==================== */}
      <div
        className="md:hidden px-3 pt-3 pb-2"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (!hasMultiple || touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          if (Math.abs(delta) > 40) {
            if (delta < 0) goNext();
            else goPrev();
          }
          touchStartX.current = null;
        }}
      >
        <div className="relative w-full aspect-square max-h-[420px] rounded-2xl overflow-hidden bg-neutral-900 shadow-xl border border-white/10">
          {renderSlideContent(currentSlide, true)}
        </div>

        {hasMultiple && (
          <div className="flex items-center justify-center gap-1.5 mt-3">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Ir al banner ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIdx ? 'w-5 bg-red-600' : 'w-1.5 bg-white/30'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* ==================== 4 TARJETAS DE BENEFICIOS ELEVADAS ==================== */}
      <div className="max-w-[1260px] mx-auto px-0 md:px-4 xl:px-0 pt-2 pb-5 md:pt-3 md:pb-6">
        {/* Desktop: 4 tarjetas blancas limpias */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {HERO_TRUST_ITEMS.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl px-4 py-3.5 shadow-sm flex items-center gap-3 hover:shadow-md transition-shadow"
            >
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                <TrustIcon id={item.id} />
              </div>
              <div className="min-w-0 text-left">
                <p className="text-[13px] font-extrabold text-neutral-900 leading-tight truncate">
                  {item.title}
                </p>
                <p className="text-xs text-neutral-500 leading-snug mt-0.5 line-clamp-2">
                  {item.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile: Carrusel circular deslizante con transición lateral fluida */}
        <div
          className="md:hidden relative overflow-hidden py-1"
          onTouchStart={(e) => {
            setTrustPaused(true);
            trustTouchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (trustTouchStartX.current !== null) {
              const endX = e.changedTouches[0]?.clientX ?? trustTouchStartX.current;
              const delta = endX - trustTouchStartX.current;
              if (Math.abs(delta) > 35) {
                if (delta < 0) goTrustNext();
                else goTrustPrev();
              }
            }
            trustTouchStartX.current = null;
            setTimeout(() => setTrustPaused(false), 4000);
          }}
        >
          <div
            onTransitionEnd={handleTrustTransitionEnd}
            className={`flex items-stretch ${
              trustAnimate ? 'transition-transform duration-500 ease-out' : ''
            }`}
            style={{
              transform: `translateX(calc(11% - ${trustTrackIdx * 78}%))`,
            }}
          >
            {extendedTrustItems.map((item, idx) => {
              const isActive = idx === trustTrackIdx;
              const isPrev = idx === trustTrackIdx - 1;
              const isNext = idx === trustTrackIdx + 1;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className="w-[78%] flex-shrink-0 px-1.5"
                >
                  <button
                    type="button"
                    onClick={isPrev ? goTrustPrev : isNext ? goTrustNext : undefined}
                    className={`w-full h-full bg-white rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left transition-all duration-500 ease-out ${
                      isActive
                        ? 'opacity-100 scale-100 shadow-lg'
                        : 'opacity-45 scale-95 cursor-pointer'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                      <TrustIcon id={item.id} accentClass={campaignPreset.accentTextClass} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-extrabold text-neutral-900 leading-tight truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-neutral-500 leading-snug mt-0.5 line-clamp-2">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Indicadores discretos */}
          <div className="flex items-center justify-center gap-1.5 mt-2.5">
            {HERO_TRUST_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goTrustTo(idx)}
                aria-label={`Ver beneficio ${item.title}`}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx === trustIdx ? `w-4 ${campaignPreset.accentBgClass}` : 'w-1.5 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
