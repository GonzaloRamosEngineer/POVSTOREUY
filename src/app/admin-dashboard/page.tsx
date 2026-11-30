import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Sparkles } from 'lucide-react';
import AdminDashboardInteractive from './components/AdminDashboardInteractive';

export const metadata: Metadata = {
  title: 'Panel de Administración - POV Store Uruguay',
  description:
    'Gestiona pedidos, inventario, pagos y analíticas de POV Store Uruguay.',
};

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      {/* Cabecera limpia estilo e-commerce */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl lg:text-2xl font-heading font-bold text-neutral-900">
            Resumen de Tienda
          </h1>
          <p className="text-xs lg:text-sm text-neutral-500 mt-0.5">
            Operación diaria de pedidos, pagos, inventario y portada de POV Store Uruguay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin-dashboard/hero"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-xs lg:text-sm font-semibold text-neutral-700 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-red-600" />
            Editar Portada
          </Link>
          <Link
            href="/admin-dashboard/inventory/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs lg:text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo producto
          </Link>
        </div>
      </div>

      {/* Contenido interactivo */}
      <AdminDashboardInteractive />
    </div>
  );
}
