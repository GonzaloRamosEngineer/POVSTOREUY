import { AlertTriangle, CheckCircle2, Clock, CreditCard, XCircle } from 'lucide-react';

interface Payment {
  id: string;
  customer: string;
  amount: number;
  method: string;
  status: 'completed' | 'pending' | 'failed';
  date: string;
}

interface PaymentMonitoringProps {
  payments: Payment[];
}

export default function PaymentMonitoring({ payments }: PaymentMonitoringProps) {
  const pendingPayments = payments.filter((p) => p.status === 'pending');

  const getBadge = (status: Payment['status']) => {
    switch (status) {
      case 'completed':
        return {
          label: 'Acreditado',
          cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />,
        };
      case 'pending':
        return {
          label: 'Pendiente',
          cls: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />,
        };
      case 'failed':
        return {
          label: 'Fallido',
          cls: 'bg-red-50 text-red-700 border-red-200',
          icon: <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />,
        };
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 lg:p-6 border border-neutral-200/80 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-heading font-bold text-neutral-900">
                Últimos pagos
              </h3>
              <p className="text-xs text-neutral-500">Actividad reciente de cobros</p>
            </div>
          </div>

          {pendingPayments.length > 0 && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              {pendingPayments.length} pendientes
            </span>
          )}
        </div>

        {payments.length === 0 ? (
          <p className="text-sm text-neutral-500 py-6 text-center">
            No hay pagos registrados en los últimos 30 días.
          </p>
        ) : (
          <div className="space-y-2.5">
            {payments.slice(0, 5).map((payment) => {
              const badge = getBadge(payment.status);
              return (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/70"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {badge.icon}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-neutral-900 truncate">
                        {payment.customer}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {payment.method} · {payment.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 flex-shrink-0">
                    <span className="text-sm font-mono font-bold text-neutral-900 whitespace-nowrap">
                      $U {payment.amount.toLocaleString('es-UY')}
                    </span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {pendingPayments.length > 0 && (
        <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900">
            Hay <strong>{pendingPayments.length}</strong> pago(s) pendiente(s) de verificación
            manual. Podés confirmarlos abriendo el pedido en la tabla superior.
          </p>
        </div>
      )}
    </div>
  );
}
