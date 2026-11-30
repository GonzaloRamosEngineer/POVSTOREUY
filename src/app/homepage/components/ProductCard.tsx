'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus } from 'lucide-react';
import AppImage from '@/components/ui/AppImage';
import Icon from '@/components/ui/AppIcon';
import {
  CampaignDiscountSeal,
  useCampaign,
} from '@/components/campaign/CampaignProvider';

export interface ProductCardProps {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  image: string;
  alt: string;
  features: string[];
  stockCount: number;
  badge?: string | { text: string; variant?: string };
  onAddToCart?: (productId: string, quantity?: number) => void;
  onViewDetails?: (productId: string) => void;
}

const ProductCard = ({
  id,
  slug,
  name,
  price,
  originalPrice,
  image,
  alt,
  stockCount,
  badge,
  onAddToCart,
}: ProductCardProps) => {
  const safeStock = Math.max(0, Number.isFinite(stockCount) ? stockCount : 0);
  const isSoldOut = safeStock === 0;
  const isLowStock = !isSoldOut && safeStock <= 5;
  const [qty, setQty] = useState(1);
  const { campaign, active: hasActiveCampaign, preset: campaignPreset } = useCampaign();

  const savingsAmount =
    originalPrice && originalPrice > price
      ? Math.round(originalPrice - price)
      : 0;
  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;

  const productUrl = `/products/${slug}`;

  const badgeText = typeof badge === 'string' ? badge : badge?.text || '';
  const badgeVariant = typeof badge === 'object' ? badge?.variant : undefined;

  const badgeClasses =
    badgeVariant === 'green' || badgeText.toUpperCase() === 'ENVÍO GRATIS'
      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
      : badgeVariant === 'orange'
      ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
      : badgeVariant === 'blue'
      ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
      : 'bg-neutral-100 text-neutral-700 ring-1 ring-neutral-200';

  const handleAdd = () => {
    if (!onAddToCart || isSoldOut) return;
    onAddToCart(id, qty);
    setQty(1);
  };

  return (
    <article className="group bg-white rounded-2xl overflow-hidden border border-neutral-200/70 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.09)] hover:border-neutral-300/80 transition-all duration-200 flex flex-col h-full">
      {/* IMAGEN 1:1 LIMPIA ENMARCADA (en modo campaña activo puede mostrar moñete de descuento) */}
      <Link href={productUrl} className="block p-2.5 pb-0">
        <div className="relative aspect-square rounded-xl bg-white overflow-hidden flex items-center justify-center">
          <AppImage
            src={image}
            alt={alt}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
          />
          {hasActiveCampaign && campaign.showProductSeal && discountPercent >= 5 && (
            <div className="absolute top-1.5 left-1.5 z-10">
              <CampaignDiscountSeal discountPercent={discountPercent} size="sm" />
            </div>
          )}
        </div>
      </Link>

      {/* CONTENIDO CENTRADO Y AIREADO */}
      <div className="px-3.5 pt-3 pb-3.5 sm:px-4 sm:pb-4 flex flex-col flex-1 text-center">
        {/* Chips comerciales arriba del título */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 min-h-[20px] mb-1.5">
          {badgeText && !isSoldOut && (
            <span
              className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wide ${badgeClasses}`}
            >
              {badgeText}
            </span>
          )}

          {isSoldOut && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wide bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200">
              <Icon name="XCircleIcon" size={11} variant="solid" />
              Agotado
            </span>
          )}

          {isLowStock && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wide bg-red-50 text-red-700 ring-1 ring-red-200">
              <Icon name="ExclamationTriangleIcon" size={11} variant="solid" />
              Últimas {safeStock}
            </span>
          )}
        </div>

        {/* Título limpio */}
        <Link href={productUrl} className="block mb-2">
          <h3 className="text-sm sm:text-[15px] font-heading font-extrabold text-neutral-900 group-hover:text-red-600 transition-colors leading-snug line-clamp-2 min-h-[38px] flex items-center justify-center">
            {name}
          </h3>
        </Link>

        {/* Precio + ahorro en pesos centrados */}
        <div className="mt-auto space-y-2.5">
          <div className="flex flex-col items-center">
            {originalPrice && originalPrice > price ? (
              <p className="text-[11px] font-mono text-neutral-400 line-through leading-none mb-1">
                $U {originalPrice.toLocaleString('es-UY')}
              </p>
            ) : (
              <div className="h-[15px]" />
            )}

            <span className="text-lg sm:text-xl font-mono font-black text-neutral-900 tracking-tight leading-tight whitespace-nowrap">
              $U {price.toLocaleString('es-UY')}
            </span>

            {savingsAmount > 0 ? (
              <span className="mt-1 inline-flex items-center px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 whitespace-nowrap">
                Ahorrás $U {savingsAmount.toLocaleString('es-UY')}
              </span>
            ) : (
              <div className="h-[22px] mt-1" />
            )}
          </div>

          {/* Barra inferior: Stepper [- 1 +] + botón AGREGAR */}
          {isSoldOut ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full h-9 px-3 bg-neutral-100 text-neutral-400 text-xs font-bold rounded-xl uppercase tracking-wider flex items-center justify-center cursor-not-allowed"
            >
              Sin stock
            </button>
          ) : onAddToCart ? (
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center h-9 rounded-xl border border-neutral-200 bg-neutral-50 px-0.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label="Restar cantidad"
                  className="w-6 h-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 disabled:opacity-30 transition-colors"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-5 text-center text-xs font-bold text-neutral-900 tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(safeStock, q + 1))}
                  disabled={qty >= safeStock}
                  aria-label="Sumar cantidad"
                  className="w-6 h-full flex items-center justify-center text-neutral-500 hover:text-neutral-900 disabled:opacity-30 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className={`flex-1 h-9 px-2.5 active:scale-[0.98] text-[11px] sm:text-xs font-extrabold rounded-xl uppercase tracking-wider transition-all shadow-sm ${campaignPreset.ctaClass}`}
              >
                Agregar
              </button>
            </div>
          ) : (
            <Link
              href={productUrl}
              className={`w-full h-9 px-3 text-xs font-extrabold rounded-xl uppercase tracking-wider transition-colors flex items-center justify-center ${campaignPreset.ctaClass}`}
            >
              Ver kit
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
