'use client';

import { CheckCircle2, Star } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import type { HomeReviewsSummary } from '@/lib/reviews/getHomeReviews';

function getInitials(name: string): string {
  const parts = (name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatRatingEs(rating: number): string {
  return rating.toFixed(1).replace('.', ',');
}

interface HomeReviewsSectionProps {
  summary?: HomeReviewsSummary;
}

export default function HomeReviewsSection({ summary }: HomeReviewsSectionProps) {
  if (!summary || summary.totalCount === 0 || summary.featured.length === 0) {
    return null;
  }

  const formattedAvg = formatRatingEs(summary.averageRating);

  return (
    <section
      id="reviews-section"
      className="w-full bg-[#F6F7F9] text-neutral-900 py-12 sm:py-16 border-t border-neutral-200/80"
    >
      <div className="max-w-6xl mx-auto px-4">
        {/* Encabezado editorial POV + Resumen numérico */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h2 className="text-xl sm:text-2xl md:text-[26px] font-heading font-black tracking-tight uppercase text-neutral-900 leading-none">
              LO QUE GRABAN{' '}
              <span className="italic text-red-600">NUESTROS CLIENTES</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2">
              Experiencias reales de creadores, riders y familias en todo Uruguay.
            </p>
          </div>

          <div className="flex items-center gap-3.5 bg-white border border-neutral-200/90 shadow-sm rounded-2xl px-4 py-2.5 self-start sm:self-auto">
            <span className="text-3xl sm:text-4xl font-heading font-black text-neutral-900 leading-none tabular-nums">
              {formattedAvg}
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${formattedAvg} de 5 estrellas`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= Math.round(summary.averageRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-neutral-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] sm:text-xs text-neutral-500 font-medium mt-0.5">
                {summary.totalCount}{' '}
                {summary.totalCount === 1
                  ? 'opinión de compra verificada'
                  : 'opiniones de compras verificadas'}
              </span>
            </div>
          </div>
        </div>

        {/* Tarjetas: carrusel horizontal en mobile, grilla de 3 columnas en desktop */}
        <div className="flex md:grid md:grid-cols-3 overflow-x-auto md:overflow-visible gap-4 lg:gap-5 pb-2 md:pb-0 snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {summary.featured.slice(0, 6).map((review) => {
            const firstPhoto = review.images?.[0];
            const cleanProductName = review.productName
              ? review.productName.split(' - ')[0].trim()
              : undefined;
            return (
              <article
                key={review.id}
                className="flex-shrink-0 w-[82vw] max-w-[320px] md:w-auto md:max-w-none snap-start bg-white border border-neutral-200/80 rounded-2xl p-5 flex flex-col justify-between shadow-[0_2px_14px_rgba(0,0,0,0.05)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.09)] hover:border-neutral-300/80 transition-all"
              >
                <div>
                  {/* Foto real del cliente (si cargó una) */}
                  {firstPhoto && (
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-neutral-100 mb-4 border border-neutral-200/70">
                      <AppImage
                        src={firstPhoto}
                        alt={`Foto de ${review.author}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Estrellas */}
                  <div className="flex items-center gap-0.5 text-amber-400 mb-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= review.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Comentario */}
                  <p className="text-sm text-neutral-700 leading-relaxed mb-3">
                    “{review.comment}”
                  </p>

                  {/* Compra verificada */}
                  {review.verified && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 mb-4">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Compra verificada</span>
                    </div>
                  )}
                </div>

                {/* Autor + Producto + Fecha */}
                <div className="pt-3.5 mt-auto border-t border-neutral-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-red-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0 shadow-sm">
                    {getInitials(review.author)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-neutral-900 truncate">
                      {review.author}
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {[cleanProductName, review.date].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
