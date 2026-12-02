'use client';

import Link from 'next/link';
import { Tag } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Icon from '@/components/ui/AppIcon';
import {
  CampaignDiscountSeal,
  useCampaign,
} from '@/components/campaign/CampaignProvider';
import { resolvePriceTiers } from '@/lib/pricing/priceTiers';
import { resolveBadgePresentation } from '@/lib/pricing/badgeStyle';

export interface ProductCardProps {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  /** Precio por transferencia (`cash_price`). Opcional. */
  cashPrice?: number | null;
  /** Precio Mercado Pago desde la web (`card_price`). Si está, es el número grande. */
  cardPrice?: number | null;
  image: string;
  alt: string;
  features: string[];
  stockCount: number;
  badge?: string | { text: string; variant?: string };
  onAddToCart?: (productId: string, quantity?: number) => void;
  onViewDetails?: (productId: string) => void;
}

const ProductCard = ({
  slug,
  name,
  price,
  originalPrice,
  cashPrice,
  cardPrice,
  image,
  alt,
  stockCount,
  badge,
}: ProductCardProps) => {
  const safeStock = Math.max(0, Number.isFinite(stockCount) ? stockCount : 0);
  const isSoldOut = safeStock === 0;
  const { campaign, active: hasActiveCampaign, preset: campaignPreset } = useCampaign();
  const showLowStockBadge = campaign.showLowStockBadge !== false;
  const lowStockThreshold =
    typeof campaign.lowStockThreshold === 'number' && campaign.lowStockThreshold >= 1
      ? campaign.lowStockThreshold
      : 5;
  const isLowStock = showLowStockBadge && !isSoldOut && safeStock <= lowStockThreshold;

  const tiers = resolvePriceTiers({ price, cashPrice, cardPrice, originalPrice });
  const { mainPrice, listPrice, savingsAmount, discountPercent } = tiers;

  const productUrl = `/products/${slug}`;

  const badgeText = typeof badge === 'string' ? badge : badge?.text || '';
  const badgeVariant = typeof badge === 'object' ? badge?.variant : undefined;
  const badgePres = resolveBadgePresentation(badgeVariant, badgeText);

  return (
    <article className="group bg-white rounded-2xl overflow-hidden border border-neutral-200/75 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.09)] hover:border-neutral-300/80 transition-all duration-200 flex flex-col h-full">
      {/* IMAGEN 1:1 LIMPIA CON SELLO, BADGE Y CINTA DE AHORRO */}
      <Link href={productUrl} className="block p-2.5 pb-0">
        <div className="relative aspect-square rounded-xl bg-white overflow-hidden flex items-center justify-center">
          <AppImage
            src={image}
            alt={alt}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
          />

          {/* Arriba izquierda: sello animado de campaña */}
          {hasActiveCampaign && campaign.showProductSeal && discountPercent >= 5 && (
            <div className="absolute top-1.5 left-1.5 z-10">
              <CampaignDiscountSeal discountPercent={discountPercent} size="sm" />
            </div>
          )}

          {/* Arriba derecha: badge personalizado o alerta de stock */}
          <div className="absolute top-1.5 right-1.5 z-10 flex flex-col items-end gap-1">
            {isSoldOut ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold rounded-full uppercase tracking-wide bg-neutral-900/85 text-white">
                Agotado
              </span>
            ) : badgeText ? (
              <span
                className={`inline-flex items-center px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold rounded-full uppercase tracking-wide shadow-xs ${badgePres.className}`}
                style={badgePres.style}
              >
                {badgeText}
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold rounded-full uppercase tracking-wide bg-red-600 text-white shadow-xs">
                <Icon name="ExclamationTriangleIcon" size={10} variant="solid" />
                Últimas {safeStock}
              </span>
            ) : null}
          </div>

          {/* Abajo izquierda: cinta negra compacta de ahorro (si tiene descuento real) */}
          {!isSoldOut && savingsAmount > 0 && (
            <div className="absolute bottom-1.5 left-1.5 z-10">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-950/90 text-white text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wide shadow-sm">
                <Tag className="w-2.5 h-2.5 flex-shrink-0" aria-hidden="true" />
                <span>Ahorrás $U {savingsAmount.toLocaleString('es-UY')}</span>
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* CONTENIDO ULTRA LIMPIO: NOMBRE + PRECIO/TACHADO + BOTÓN "LO QUIERO" */}
      <div className="px-3 pt-3 pb-3.5 sm:px-4 sm:pb-4 flex flex-col flex-1 text-center">
        <Link href={productUrl} className="block mb-2">
          <h3 className="text-[13px] sm:text-[15px] font-heading font-extrabold text-neutral-900 group-hover:text-red-600 transition-colors leading-snug line-clamp-2 min-h-[36px] flex items-center justify-center">
            {name}
          </h3>
        </Link>

        <div className="mt-auto space-y-3">
          {/* Precio principal + Precio tachado en una sola línea */}
          <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 leading-none">
            <span className="text-base sm:text-lg font-mono font-black text-red-600 tracking-tight whitespace-nowrap">
              $U {mainPrice.toLocaleString('es-UY')}
            </span>
            {listPrice !== null && (
              <span className="text-xs sm:text-[13px] font-mono text-neutral-400 line-through whitespace-nowrap">
                $U {listPrice.toLocaleString('es-UY')}
              </span>
            )}
          </div>

          {/* Botón único de ancho completo: "Lo quiero" → directo a la ficha */}
          {isSoldOut ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full h-10 px-3 bg-neutral-100 text-neutral-400 text-xs font-bold rounded-xl uppercase tracking-wider flex items-center justify-center cursor-not-allowed"
            >
              Sin stock
            </button>
          ) : (
            <Link
              href={productUrl}
              className={`w-full h-10 px-3 active:scale-[0.98] text-xs sm:text-[13px] font-extrabold rounded-xl tracking-wide transition-all shadow-sm flex items-center justify-center ${campaignPreset.ctaClass}`}
            >
              Lo quiero
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
