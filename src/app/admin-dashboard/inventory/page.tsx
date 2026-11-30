import type { Metadata } from 'next';
import InventoryPageInteractive from './components/InventoryPageInteractive';

export const metadata: Metadata = {
  title: 'Inventario - Admin | POV Store Uruguay',
  description: 'Gestiona productos, stock y estado de publicación.',
};

export default function AdminInventoryPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm px-5 py-4">
        <h1 className="text-xl lg:text-2xl font-heading font-bold text-neutral-900">
          Inventario y Kits
        </h1>
        <p className="text-xs lg:text-sm text-neutral-500 mt-0.5">
          Gestioná productos, stock, precios, packs y estado de publicación.
        </p>
      </div>

      <InventoryPageInteractive />
    </div>
  );
}
