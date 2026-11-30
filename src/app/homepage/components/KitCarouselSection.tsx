'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard, { ProductCardProps } from './ProductCard';
import { useCampaign } from '@/components/campaign/CampaignProvider';

interface KitCarouselSectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  viewAllHref: string;
  items: Omit<ProductCardProps, 'onAddToCart' | 'onViewDetails'>[];
  onAddToCart?: (productId: string, quantity?: number) => void;
}

function renderAccentTitle(title: string, accentClass: string) {
  const parts = title.trim().split(/\s+/);
  if (parts.length < 2) {
    return <span>{title}</span>;
  }
  const lead = parts.slice(0, -1).join(' ');
  const accent = parts[parts.length - 1];
  return (
    <>
      <span>{lead} </span>
      <span className={`${accentClass} italic`}>{accent}</span>
    </>
  );
}

export default function KitCarouselSection({
  id,
  title,
  subtitle,
  viewAllHref,
  items,
  onAddToCart,
}: KitCarouselSectionProps) {
  const { preset: campaignPreset } = useCampaign();
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (paused || items.length <= 1) return;

    const timer = setInterval(() => {
      const el = scrollerRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 8) return; // En desktop cuando entran todos no hace falta mover

      const firstCard = el.firstElementChild as HTMLElement | null;
      const step = firstCard ? firstCard.offsetWidth + 12 : Math.round(el.clientWidth * 0.5);

      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 4200);

    return () => clearInterval(timer);
  }, [paused, items.length]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  if (items.length === 0) return null;

  const pauseTemporarily = () => {
    setPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => setPaused(false), 6000);
  };

  const scrollByAmount = (direction: 'left' | 'right') => {
    pauseTemporarily();
    const el = scrollerRef.current;
    if (!el) return;
    const delta = Math.round(el.clientWidth * 0.75);
    el.scrollBy({
      left: direction === 'left' ? -delta : delta,
      behavior: 'smooth',
    });
  };

  return (
    <section id={id} className="pt-10 sm:pt-12 pb-2 px-4 max-w-[1260px] mx-auto">
      {/* Cabecera editorial con línea divisoria + pill "Ver todo →" */}
      <div className="flex items-center gap-4 mb-5">
        <div className="flex-shrink-0">
          <h2 className="text-xl sm:text-2xl md:text-[26px] font-black uppercase tracking-tight text-neutral-900 leading-none">
            {renderAccentTitle(title, campaignPreset.accentTextClass)}
          </h2>
          {subtitle && (
            <p className="text-xs text-neutral-500 mt-1 hidden sm:block">{subtitle}</p>
          )}
        </div>

        <div className="hidden sm:block flex-1 h-px bg-neutral-200/90" />

        <div className="flex items-center gap-2 ml-auto sm:ml-0 flex-shrink-0">
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-neutral-200 bg-white hover:border-red-300 hover:text-red-600 text-xs font-bold text-neutral-700 shadow-sm transition-colors whitespace-nowrap"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Carrusel con flechas laterales suaves en tablet/desktop y 2-up en mobile */}
      <div className="relative group/carousel">
        {items.length > 4 && (
          <>
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              aria-label={`Anterior en ${title}`}
              className="hidden lg:flex absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md text-neutral-700 hover:text-neutral-900 items-center justify-center transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              aria-label={`Siguiente en ${title}`}
              className="hidden lg:flex absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-neutral-200 shadow-md text-neutral-700 hover:text-neutral-900 items-center justify-center transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        <div
          ref={scrollerRef}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={pauseTemporarily}
          className={`flex ${
            items.length <= 4
              ? items.length === 3
                ? 'lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0'
                : 'lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0'
              : ''
          } overflow-x-auto gap-3 sm:gap-4 lg:gap-5 pb-3 snap-x snap-mandatory -mx-4 px-4 lg:mx-0 lg:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex-shrink-0 w-[46vw] min-w-[172px] max-w-[240px] sm:w-[240px] snap-start ${
                items.length <= 4
                  ? 'lg:w-auto lg:max-w-none'
                  : 'lg:w-[calc(25%-15px)] lg:max-w-none'
              }`}
            >
              <ProductCard {...item} onAddToCart={onAddToCart} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
