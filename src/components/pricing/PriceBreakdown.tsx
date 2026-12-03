import { Landmark, Tag } from 'lucide-react';
import type { PriceTiers } from '@/lib/pricing/priceTiers';
import { priceMessages as msg } from '@/messages/priceMessages';

/**
 * Desglose de precios de un producto o kit. Un solo componente para la card,
 * la caja de la página de producto y las filas del selector de kits, así los
 * tres lugares dicen siempre lo mismo.
 *
 * Regla: el número grande es el de Mercado Pago. El de transferencia es una
 * línea secundaria con su etiqueta; el tachado se rotula "Precio de lista".
 */

type Variant = 'card' | 'detail' | 'row';

interface PriceBreakdownProps {
  tiers: PriceTiers;
  variant: Variant;
  /** "Hasta 12 cuotas sin interés": sólo tiene sentido en la página de producto. */
  showInstallments?: boolean;
}

const fmt = (n: number) => n.toLocaleString('es-UY');
const fmtInstallment = (n: number) =>
  (n / 12).toLocaleString('es-UY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function PriceBreakdown({
  tiers,
  variant,
  showInstallments = false,
}: PriceBreakdownProps) {
  const { listPrice, mainPrice, transferPrice, transferSavings, savingsAmount } = tiers;

  if (variant === 'card') {
    return (
      <div className="flex flex-col items-center">
        {listPrice !== null ? (
          <p className="mb-1 flex flex-wrap items-baseline justify-center gap-x-1.5 leading-none">
            <span className="text-[10px] text-neutral-400">{msg.listPrice}</span>
            <span className="text-[11px] font-mono text-neutral-400 line-through">
              $U {fmt(listPrice)}
            </span>
          </p>
        ) : (
          <div className="h-[15px]" />
        )}

        <span className="text-lg sm:text-xl font-mono font-black text-neutral-900 tracking-tight leading-tight whitespace-nowrap">
          $U {fmt(mainPrice)}
        </span>

        {savingsAmount > 0 ? (
          <span className="mt-1 inline-flex items-center px-2 py-0.5 text-[10px] sm:text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 whitespace-nowrap">
            {msg.savings(fmt(savingsAmount))}
          </span>
        ) : (
          <div className="h-[22px] mt-1" />
        )}

        {transferPrice !== null ? (
          <p className="mt-1.5 inline-flex items-center justify-center gap-1 text-[11px] leading-none font-semibold text-emerald-700 whitespace-nowrap">
            <Landmark className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
            <span className="font-mono">$U {fmt(transferPrice)}</span>
            <span>{msg.transferShort}</span>
          </p>
        ) : (
          <div className="h-[16px] mt-1.5" />
        )}
      </div>
    );
  }

  if (variant === 'row') {
    return (
      <div className="text-right flex-shrink-0">
        {listPrice !== null && (
          <p className="text-[11px] font-mono text-neutral-400 line-through leading-none mb-0.5">
            $U {fmt(listPrice)}
          </p>
        )}
        <p className="text-base sm:text-lg font-mono font-black text-neutral-900 leading-none">
          $U {fmt(mainPrice)}
        </p>
        {savingsAmount > 0 && (
          <span className="inline-block mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
            {msg.savings(fmt(savingsAmount))}
          </span>
        )}
        {transferPrice !== null && (
          <p className="mt-1 inline-flex items-center justify-end gap-1 text-[10px] leading-none font-semibold text-emerald-700 whitespace-nowrap">
            <Landmark className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
            <span className="font-mono">$U {fmt(transferPrice)}</span>
            <span>{msg.transferShort}</span>
          </p>
        )}
      </div>
    );
  }

  // variant === 'detail'
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        {listPrice !== null && (
          <p className="flex items-baseline gap-1.5 leading-none">
            <span className="text-xs text-neutral-500">{msg.listPrice}</span>
            <span className="text-sm font-mono text-neutral-400 line-through">
              $U {fmt(listPrice)}
            </span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[26px] sm:text-[36px] font-mono font-black text-neutral-900 tracking-tight leading-none whitespace-nowrap">
            $U {fmt(mainPrice)}
          </span>
          {savingsAmount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide bg-neutral-950 text-white shadow-sm whitespace-nowrap">
              <Tag className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" aria-hidden="true" />
              <span>{msg.savings(fmt(savingsAmount))}</span>
            </span>
          )}
        </div>

        {showInstallments && mainPrice > 0 && (
          <div className="pt-1 leading-snug">
            <p className="text-sm text-neutral-900">
              {msg.installmentsPrefix}{' '}
              <strong className="font-mono font-black">
                $U {fmtInstallment(mainPrice)}
              </strong>
            </p>
            <p className="text-xs sm:text-[13px] text-neutral-500">
              {msg.installmentsSub}
            </p>
          </div>
        )}
      </div>

      {transferPrice !== null && (
        <div className="pt-3 border-t border-neutral-200/80 space-y-0.5">
          <p className="flex items-center gap-1.5 text-base font-bold text-emerald-700 leading-snug">
            <Landmark className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>
              {msg.transferLong}:{' '}
              <span className="font-mono font-black">$U {fmt(transferPrice)}</span>
            </span>
          </p>
          {transferSavings > 0 && (
            <p className="text-xs sm:text-[13px] font-medium text-emerald-700/90">
              {msg.transferSavingsExtra(fmt(transferSavings))}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
