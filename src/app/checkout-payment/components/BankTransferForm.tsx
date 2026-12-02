'use client';

import Icon from '@/components/ui/AppIcon';
import { checkoutMessages } from '@/messages/checkoutMessages';

interface BankTransferFormProps {
  onSubmit: () => void;
  referenceNumber: string;
  isProcessing: boolean;
  total: number;
  savingsVsCard?: number;
}

export default function BankTransferForm({
  referenceNumber,
  onSubmit,
  isProcessing,
  total,
  savingsVsCard = 0,
}: BankTransferFormProps) {
  const { bankTransferForm } = checkoutMessages;

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Tarjeta de Beneficio */}
      <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200 rounded-xl p-5 sm:p-6 relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm border border-emerald-100 flex-shrink-0">
              <Icon name="BanknotesIcon" size={24} className="text-emerald-600" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-600 text-white rounded-full text-[11px] font-bold mb-1.5">
                {savingsVsCard > 0
                  ? `AHORRÁS $U ${savingsVsCard.toLocaleString('es-UY')}`
                  : bankTransferForm.discountApplied}
              </div>
              <h3 className="text-base font-heading font-bold text-emerald-950">
                {bankTransferForm.benefitTitle}
              </h3>
              <p className="text-emerald-800/90 text-xs sm:text-sm mt-0.5">
                {bankTransferForm.benefitDesc}
              </p>
            </div>
          </div>

          <div className="sm:text-right border-t sm:border-t-0 border-emerald-200/70 pt-3 sm:pt-0 flex sm:block items-baseline justify-between">
            <span className="text-xs font-medium text-emerald-800">Total a transferir</span>
            <p className="text-2xl font-mono font-bold text-emerald-950">
              $U {total.toLocaleString('es-UY')}
            </p>
          </div>
        </div>
      </div>

      {/* Cómo funciona */}
      <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          ¿Cómo funciona?
        </p>
        <ol className="space-y-2 text-xs sm:text-sm text-neutral-700">
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-neutral-900 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
              1
            </span>
            <span>Confirmás tu pedido acá y te reservamos el stock inmediatamente.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-neutral-900 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
              2
            </span>
            <span>
              Se abre WhatsApp con tu número de pedido para pasarte los datos de cuenta (BROU / Itaú / Prex) y recibir tu comprobante.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-neutral-900 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
              3
            </span>
            <span>Apenas verificamos la transferencia, despachamos por DAC o coordinamos retiro.</span>
          </li>
        </ol>
      </div>

      {/* Botón de Acción Principal */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={isProcessing}
        className="group relative w-full flex items-center justify-center gap-3 px-6 py-4 bg-[#25D366] hover:bg-[#1ebd59] text-white font-bold text-base sm:text-lg rounded-xl transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-wait"
      >
        {isProcessing ? (
          <>
            <Icon name="ArrowPathIcon" size={22} className="animate-spin" />
            <span>{bankTransferForm.processing}</span>
          </>
        ) : (
          <>
            <Icon name="ChatBubbleLeftRightIcon" size={24} className="text-white" />
            <span>Confirmar pedido por WhatsApp</span>
            <Icon
              name="ArrowRightIcon"
              size={18}
              className="group-hover:translate-x-1 transition-transform"
            />
          </>
        )}
      </button>

      <p className="text-center text-xs text-muted-foreground">
        {bankTransferForm.referenceLabel}{' '}
        <span className="font-mono font-bold text-foreground">{referenceNumber}</span>
      </p>
    </div>
  );
}
