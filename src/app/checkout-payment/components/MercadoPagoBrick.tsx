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

type ProcessingStage = 'idle' | 'creating' | 'charging' | 'confirmed';

interface MercadoPagoBrickProps {
  amount: number;
  payerEmail: string;
  ensureOrder: () => Promise<{ orderId: string; orderNumber: string; total: number }>;
  onSuccess: (result: BrickPaymentResult) => void;
  onPayWithMpWallet: () => void;
  isRedirectingWallet?: boolean;
}

export default function MercadoPagoBrick({
  amount,
  payerEmail,
  ensureOrder,
  onSuccess,
  onPayWithMpWallet,
  isRedirectingWallet = false,
}: MercadoPagoBrickProps) {
  const publicKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY?.trim() || '';
  const [sdkReady, setSdkReady] = useState(false);
  const [brickReady, setBrickReady] = useState(false);
  const [processingStage, setProcessingStage] = useState<ProcessingStage>('idle');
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
          disabled={isRedirectingWallet}
          onClick={onPayWithMpWallet}
          className="px-4 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
        >
          {isRedirectingWallet ? 'Redirigiendo a Mercado Pago...' : 'Continuar en Mercado Pago'}
        </button>
      </div>
    );
  }

  const handleSubmit = async (formData: any) => {
    setRejectionMessage(null);
    setBrickError(null);
    setProcessingStage('creating');

    try {
      const order = await ensureOrder();

      if (mountedRef.current) {
        setProcessingStage('charging');
      }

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
          setProcessingStage('idle');
          setRejectionMessage(errMsg);
        }
        return;
      }

      if (data.ok && (data.status === 'approved' || data.status === 'pending')) {
        if (mountedRef.current) {
          setProcessingStage('confirmed');
        }
        onSuccess({
          status: data.status,
          orderId: data.orderId || order.orderId,
          orderNumber: data.orderNumber || order.orderNumber,
          lookupToken: data.lookupToken || null,
        });
        return;
      }

      // Pago rechazado por el emisor: cerramos overlay y mostramos mensaje claro en español.
      if (mountedRef.current) {
        setProcessingStage('idle');
        setRejectionMessage(
          data?.message ||
            'Tu tarjeta fue rechazada. Revisá los datos o probá con otra tarjeta.'
        );
      }
    } catch (err: any) {
      console.error('[MercadoPagoBrick] submit error:', err);
      if (mountedRef.current) {
        setProcessingStage('idle');
        setRejectionMessage(
          err?.message || 'Error de conexión al procesar el pago. Intentá nuevamente.'
        );
      }
    }
  };

  const overlayTitle =
    processingStage === 'creating'
      ? 'Registrando tu pedido...'
      : processingStage === 'charging'
        ? 'Validando tu tarjeta con Mercado Pago...'
        : '¡Pago confirmado!';

  const overlaySubtitle =
    processingStage === 'creating'
      ? 'Reservando tu stock de forma segura.'
      : processingStage === 'charging'
        ? 'Estamos autorizando el pago con tu banco. Esto suele demorar unos segundos.'
        : 'Ya estamos abriendo el comprobante de tu compra...';

  const progressPercent =
    processingStage === 'creating' ? 35 : processingStage === 'charging' ? 75 : 100;

  return (
    <div className="space-y-4">
      {/* Overlay en vivo mientras se procesa el cobro para que nunca parezca tildado */}
      {processingStage !== 'idle' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-live="assertive"
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-neutral-200 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center bg-neutral-100">
              {processingStage === 'confirmed' ? (
                <Icon name="CheckCircleIcon" size={34} className="text-emerald-600" variant="solid" />
              ) : (
                <div className="w-8 h-8 border-[3px] border-neutral-900 border-t-transparent rounded-full animate-spin" />
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-heading font-bold text-neutral-900">{overlayTitle}</h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {overlaySubtitle}
              </p>
            </div>

            <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  processingStage === 'confirmed' ? 'bg-emerald-600' : 'bg-neutral-900'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-neutral-500 pt-1">
              <Icon name="LockClosedIcon" size={13} className="text-emerald-600" variant="solid" />
              <span>Pago encriptado por Mercado Pago · No cierres esta ventana</span>
            </div>
          </div>
        </div>
      )}

      {/* Bloque destacado de seguridad y respaldo */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-white border border-emerald-200 flex items-center justify-center flex-shrink-0 shadow-xs">
            <Icon name="ShieldCheckIcon" size={20} className="text-emerald-600" variant="solid" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-emerald-950">
              Pago 100% procesado y protegido por Mercado Pago
            </p>
            <p className="text-[11px] sm:text-xs text-emerald-900/80 leading-snug">
              Conexión encriptada SSL 256-bit. POV Store nunca accede ni guarda los datos de tu tarjeta.
            </p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-neutral-600 flex-shrink-0">
          <span className="px-2 py-0.5 rounded bg-white border border-emerald-200/80">Visa</span>
          <span className="px-2 py-0.5 rounded bg-white border border-emerald-200/80">Master</span>
          <span className="px-2 py-0.5 rounded bg-white border border-emerald-200/80">OCA</span>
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
              disabled={isRedirectingWallet}
              onClick={onPayWithMpWallet}
              className="px-3.5 py-2 rounded-lg bg-neutral-900 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors disabled:opacity-60"
            >
              {isRedirectingWallet ? 'Redirigiendo...' : 'Pagar desde Mercado Pago'}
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
                  formSubmit: `Pagar $${amount.toLocaleString('es-UY')} de forma segura`,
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

      {/* Micro-sellos de confianza */}
      <div className="pt-3 border-t border-neutral-200/80 space-y-2">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-neutral-500">
          <span className="inline-flex items-center gap-1">
            <Icon name="LockClosedIcon" size={13} className="text-emerald-600" variant="solid" />
            Encriptación SSL
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="ShieldCheckIcon" size={13} className="text-emerald-600" variant="solid" />
            Respaldo Mercado Pago
          </span>
          <span className="inline-flex items-center gap-1">
            <Icon name="CheckBadgeIcon" size={13} className="text-neutral-700" variant="solid" />
            Garantía oficial Uruguay
          </span>
        </div>

        <p className="text-center text-[11px] text-neutral-500">
          Procesado de forma segura por Mercado Pago. Los datos de tu tarjeta no pasan por nuestros servidores.
        </p>
      </div>
    </div>
  );
}
