import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Package, Pencil } from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  threshold: number;
  status: 'critical' | 'low' | 'normal';
}

interface InventoryAlertsProps {
  items: InventoryItem[];
}

export default function InventoryAlerts({ items }: InventoryAlertsProps) {
  const alertItems = items.filter((item) => item.status !== 'normal');

  if (alertItems.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-5 lg:p-6 border border-neutral-200/80 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-heading font-bold text-neutral-900">
                Inventario saludable
              </h3>
              <p className="text-xs text-neutral-500">Sin alertas de stock bajo</p>
            </div>
          </div>
          <p className="text-sm text-neutral-600">
            Todos los productos activos cuentan con stock suficiente en este momento.
          </p>
        </div>

        <Link
          href="/admin-dashboard/inventory"
          className="mt-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
        >
          <Package className="w-4 h-4" />
          Ver inventario completo
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 lg:p-6 border border-neutral-200/80 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-heading font-bold text-neutral-900">
                Alertas de inventario
              </h3>
              <p className="text-xs text-neutral-500">Productos por debajo del mínimo</p>
            </div>
          </div>
          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            {alertItems.length} {alertItems.length === 1 ? 'alerta' : 'alertas'}
          </span>
        </div>

        <div className="space-y-2.5">
          {alertItems.map((item) => {
            const isCritical = item.status === 'critical';
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border ${
                  isCritical
                    ? 'bg-red-50/70 border-red-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-neutral-900 truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    Stock actual:{' '}
                    <span
                      className={`font-mono font-bold ${
                        isCritical ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {item.stock} u.
                    </span>
                  </p>
                </div>

                <Link
                  href={`/admin-dashboard/inventory/${item.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-neutral-200 hover:border-neutral-300 text-xs font-semibold text-neutral-700 hover:text-neutral-900 transition-colors flex-shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      <Link
        href="/admin-dashboard/inventory"
        className="mt-5 inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-neutral-900 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
      >
        <Package className="w-4 h-4" />
        Ver inventario completo
      </Link>
    </div>
  );
}
