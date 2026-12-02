'use client';

import { useEffect, useRef, useState } from 'react';
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react';
import Icon from '@/components/ui/AppIcon';

let mpInitializedKey: string | null = null;

export interface BrickPaymentResult {
  status: 'approved' | 'pending';
  orderId: string;
  orderNumber: string;
  lookupToken: string | null;
}

interface MercadoPagoBrickProps {
  amount: number;
  payerEmail: string;
  ensureOrder: () => Promise<{ orderId: string; orderNumber: string; total: number }>;
  onSuccess: (result: BrickPaymentResult) => void;
  onFallbackToCheckoutPro: () => void;
}

export default function MercadoPagoBrick({
  amount,
  payerEmail,
  ensureOrder,
  onSuccess,
  onFallbackToCheckoutPro,
}: MercadoPagoBrickProps) {
  const publicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY?.trim() || '';
  const [sdkReady, setSdkReady] = useState(false);
  const [brickReady, setBrickReady] = useState(false);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);
  const [brickError, setBrickError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!publicKey) return;
    if (mpInitializedKey !== publicKey) {
      initMercadoPago(publicKey, { locale: 'es-UY' });
      mpInitializedKey = publicKey;
    }
    setSdkReady(true);
  }, [publicKey]);

  if (!publicKey) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Icon name="ExclamationTriangleIcon" size={20} className="text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">El pago embebido con tarjeta no está disponible en este momento.</p>
            <p className="text-amber-800/90 mt-1">
              Podés pagar con tu tarjeta sin problema desde el checkout oficial de Mercado Pago.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onFallbackToCheckoutPro}
          className="px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Continuar con Checkout de Mercado Pago
        </button>
      </div>
    );
  }

  const handleSubmit = async (formData: any) => {
    setRejectionMessage(null);
    setBrickError(null);

    try {
      const order = await ensureOrder();

      const resp = await fetch('/api/mp-process-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.orderId,
          token: formData?.token,
          payment_method_id: formData?.payment_method_id,
          issuer_id: formData?.issuer_id,
          installments: formData?.installments,
          payer: {
            email: formData?.payer?.email || payerEmail,
            identification: formData?.payer?.identification,
          },
        }),
      });

      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        const errMsg =
          data?.error || 'No pudimos procesar el pago. Verificá los datos e intentá nuevamente.';
        if (mountedRef.current) {
          setRejectionMessage(errMsg);
        }
        return;
      }

      if (data.ok && (data.status === 'approved' || data.status === 'pending')) {
        onSuccess({
          status: data.status,
          orderId: data.orderId || order.orderId,
          orderNumber: data.orderNumber || order.orderNumber,
          lookupToken: data.lookupToken || null,
        });
        return;
      }

      // Pago rechazado por el emisor: mostramos mensaje claro en español y dejamos reintentar.
      if (mountedRef.current) {
        setRejectionMessage(
          data?.message ||
            'Tu tarjeta fue rechazada. Revisá los datos o probá con otra tarjeta.'
        );
      }
    } catch (err: any) {
      console.error('[MercadoPagoBrick] submit error:', err);
      if (mountedRef.current) {
        setRejectionMessage(
          err?.message || 'Error de conexión al procesar el pago. Intentá nuevamente.'
        );
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 border border-neutral-200 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Icon name="LockClosedIcon" size={18} className="text-emerald-600 flex-shrink-0" variant="solid" />
          <p className="text-xs sm:text-sm text-neutral-700">
            <span className="font-semibold text-neutral-900">Pago seguro en el sitio</span> · Procesado y encriptado por Mercado Pago.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
          <span className="px-2 py-0.5 rounded bg-white border border-neutral-200">Visa</span>
          <span className="px-2 py-0.5 rounded bg-white border border-neutral-200">Master</span>
          <span className="px-2 py-0.5 rounded bg-white border border-neutral-200">OCA</span>
        </div>
      </div>

      {rejectionMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 animate-in fade-in duration-200"
        >
          <Icon name="ExclamationCircleIcon" size={20} className="text-red-600 flex-shrink-0 mt-0.5" variant="solid" />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-red-900">No pudimos aprobar el pago</p>
            <p className="text-red-800 mt-0.5">{rejectionMessage}</p>
            <p className="text-xs text-red-700/80 mt-2">
              Podés corregir los datos o probar con otra tarjeta acá mismo sin perder tus datos de envío.
            </p>
          </div>
        </div>
      )}

      {brickError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
          <p className="text-sm text-amber-900 font-medium">{brickError}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setBrickError(null);
                setBrickReady(false);
                setRetryKey((k) => k + 1);
              }}
              className="px-3.5 py-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
            >
              Reintentar cargar formulario
            </button>
            <button
              type="button"
              onClick={onFallbackToCheckoutPro}
              className="px-3.5 py-2 rounded-lg bg-neutral-900 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
            >
              Pagar desde Mercado Pago
            </button>
          </div>
        </div>
      )}

      {!brickReady && !brickError && (
        <div className="space-y-3 py-4 animate-pulse" aria-label="Cargando formulario de tarjeta">
          <div className="h-11 rounded-lg bg-neutral-100" />
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-lg bg-neutral-100" />
            <div className="h-11 rounded-lg bg-neutral-100" />
          </div>
          <div className="h-11 rounded-lg bg-neutral-100" />
          <div className="h-12 rounded-xl bg-neutral-200" />
        </div>
      )}

      {sdkReady && !brickError && (
        <div className={brickReady ? 'block' : 'h-0 overflow-hidden opacity-0'}>
          <CardPayment
            key={`mp-card-${amount}-${retryKey}`}
            initialization={{
              amount,
              payer: {
                email: payerEmail || undefined,
              },
            }}
            customization={{
              paymentMethods: {
                maxInstallments: 12,
              },
              visual: {
                style: {
                  theme: 'default',
                  customVariables: {
                    baseColor: '#111111',
                    baseColorFirstVariant: '#262626',
                    baseColorSecondVariant: '#404040',
                    buttonTextColor: '#FFFFFF',
                    borderRadiusSmall: '8px',
                    borderRadiusMedium: '12px',
                    borderRadiusLarge: '14px',
                  },
                },
                texts: {
                  formSubmit: `Pagar $${amount.toLocaleString('es-UY')}`,
                },
              },
            }}
            onSubmit={handleSubmit}
            onReady={() => {
              if (mountedRef.current) setBrickReady(true);
            }}
            onError={(error) => {
              console.error('[MercadoPagoBrick] Brick error:', error);
              if (mountedRef.current && !brickReady) {
                setBrickError(
                  'No pudimos cargar el formulario de tarjeta. Podés reintentar o continuar en Mercado Pago.'
                );
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
