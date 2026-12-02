import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';
import { formatUYU } from '@/lib/format/currency';
import { orderTrackingMessages } from '@/messages/orderTrackingMessages';
import Card, { CardTitle } from './Card';

const STATUS_STYLE: Record<string, string> = {
  completed: 'bg-green-600/10 text-green-700',
  pending: 'bg-orange-600/10 text-orange-700',
  failed: 'bg-red-600/10 text-red-700',
  refunded: 'bg-zinc-500/10 text-zinc-700',
};

type Props = {
  method: string;
  status: string;
  total: number;
  transactionId: string | null;
  canRetryPayment?: boolean;
  onRetryPayment?: () => void;
  onChangePaymentMethod?: () => void;
  isRetrying?: boolean;
  retryError?: string | null;
};

export default function PaymentCard({
  method,
  status,
  total,
  transactionId,
  canRetryPayment = false,
  onRetryPayment,
  onChangePaymentMethod,
  isRetrying = false,
  retryError = null,
}: Props) {
  const m = orderTrackingMessages.payment;

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <CardTitle>{m.title}</CardTitle>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[status] ?? STATUS_STYLE.pending}`}
        >
          {m.status[status] ?? m.status.pending}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted">
          <Icon
            name={method === 'bank_transfer' ? 'BuildingLibraryIcon' : 'CreditCardIcon'}
            size={20}
            className="text-foreground"
          />
        </span>
        <div className="min-w-0">
          <p className="font-medium text-foreground">{m.methods[method] ?? method}</p>
          <p className="text-sm text-muted-foreground">{formatUYU(total)}</p>
        </div>
      </div>

      {transactionId && (
        <p className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>{m.transactionId}</span>
          <span className="truncate font-mono text-foreground">{transactionId}</span>
        </p>
      )}

      {canRetryPayment && onRetryPayment && (
        <div className="mt-4 space-y-2.5 border-t border-border pt-4 print:hidden">
          {retryError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 border border-red-200">
              {retryError}
            </p>
          )}
          <button
            type="button"
            disabled={isRetrying}
            onClick={onRetryPayment}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 px-4 py-3 text-sm font-semibold text-white transition-colors disabled:opacity-60 disabled:cursor-wait"
          >
            {isRetrying ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Abriendo Mercado Pago...</span>
              </>
            ) : (
              <>
                <span>Completar pago en Mercado Pago</span>
                <Icon name="ArrowRightIcon" size={16} />
              </>
            )}
          </button>
          {onChangePaymentMethod ? (
            <button
              type="button"
              onClick={onChangePaymentMethod}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted px-4 py-2.5 text-xs font-semibold text-foreground transition-colors"
            >
              Elegir otro medio de pago (tarjeta o transferencia)
            </button>
          ) : (
            <Link
              href="/checkout-payment?step=2"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background hover:bg-muted px-4 py-2.5 text-xs font-semibold text-foreground transition-colors"
            >
              Elegir otro medio de pago (tarjeta o transferencia)
            </Link>
          )}
        </div>
      )}
    </Card>
  );
}
