'use client';

import Icon from '@/components/ui/AppIcon';
import { globalMessages } from '@/messages/globalMessages';

type DeliveryMethod = 'delivery' | 'pickup';

interface OrderItem {
  id: string;
  name: string;
  model: string;
  price: number;
  quantity: number;
  image: string;
  alt: string;
}

interface OrderSummaryProps {
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  isExpanded: boolean;
  onToggle: () => void;
  deliveryMethod: DeliveryMethod;
  pickupAddress: string;
  paymentMethod?: 'mercadopago' | 'bank_transfer';
  savingsVsCard?: number;
}

export default function OrderSummary({
  items,
  subtotal,
  shipping,
  total,
  isExpanded,
  onToggle,
  deliveryMethod,
  pickupAddress,
  paymentMethod = 'mercadopago',
  savingsVsCard = 0,
}: OrderSummaryProps) {
  const { orderSummary } = globalMessages;
  const installmentAmount = Math.round(total / 12);

  return (
    <div className="bg-card rounded-xl border border-border p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-heading font-semibold text-foreground">
            {orderSummary.title}
          </h2>
          <p className="text-xs text-muted-foreground">
            {items.reduce((acc, i) => acc + i.quantity, 0)}{' '}
            {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? 'producto' : 'productos'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="text-xs font-medium text-muted-foreground hover:text-foreground transition-smooth"
        >
          {isExpanded ? orderSummary.actions.toggleHide : orderSummary.actions.toggleShow}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-3 border-b border-border pb-4">
          {items.map((it) => (
            <div key={it.id} className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-border bg-muted flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image} alt={it.alt} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {it.name}
                  {it.model ? ` - ${it.model}` : ''}
                </p>
                <p className="text-xs text-muted-foreground">
                  {it.quantity} × $U {it.price.toLocaleString('es-UY')}
                </p>
              </div>
              <div className="text-sm font-mono font-medium text-foreground">
                $U {(it.price * it.quantity).toLocaleString('es-UY')}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{orderSummary.subtotal}</span>
          <span className="text-sm font-mono text-foreground">
            $U {subtotal.toLocaleString('es-UY')}
          </span>
        </div>

        <div className="flex items-start justify-between gap-4">
          <span className="text-sm text-muted-foreground">{orderSummary.shipping}</span>
          <div className="text-right">
            <span
              className={`text-sm font-mono ${
                deliveryMethod === 'pickup' || shipping === 0
                  ? 'text-emerald-600 font-semibold'
                  : 'text-foreground'
              }`}
            >
              {deliveryMethod === 'pickup'
                ? orderSummary.pickupFree
                : shipping === 0
                  ? orderSummary.free
                  : `$U ${shipping.toLocaleString('es-UY')}`}
            </span>

            {deliveryMethod === 'pickup' && (
              <div className="mt-1 text-xs text-muted-foreground flex items-start justify-end gap-1.5">
                <Icon name="MapPinIcon" size={14} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                <span className="max-w-[230px]">{pickupAddress}</span>
              </div>
            )}
          </div>
        </div>

        {paymentMethod === 'bank_transfer' && savingsVsCard > 0 && (
          <div className="flex items-center justify-between text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs font-semibold">
            <span>Ahorro por transferencia</span>
            <span className="font-mono">-$U {savingsVsCard.toLocaleString('es-UY')}</span>
          </div>
        )}

        <div className="pt-3 border-t border-border space-y-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-base font-semibold text-foreground">{orderSummary.total}</span>
            <span className="text-2xl font-mono font-bold text-foreground">
              $U {total.toLocaleString('es-UY')}
            </span>
          </div>

          {paymentMethod === 'mercadopago' ? (
            <p className="text-xs text-muted-foreground text-right">
              Hasta <span className="font-semibold text-foreground">12 cuotas sin interés</span> de $U{' '}
              {installmentAmount.toLocaleString('es-UY')}
            </p>
          ) : (
            <p className="text-xs text-emerald-700 font-medium text-right">
              Precio especial pagando por transferencia
            </p>
          )}
        </div>
      </div>

      {/* Trust mini-footer */}
      <div className="pt-3 border-t border-border grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Icon name="ShieldCheckIcon" size={15} className="text-emerald-600 flex-shrink-0" />
          <span>Garantía oficial UY</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Icon name="TruckIcon" size={15} className="text-neutral-700 flex-shrink-0" />
          <span>Envíos DAC 24-48hs</span>
        </div>
      </div>
    </div>
  );
}
