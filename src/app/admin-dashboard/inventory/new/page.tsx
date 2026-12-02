import type { Metadata } from 'next';
import ProductForm from '../components/ProductForm';

export const metadata: Metadata = {
  title: 'Nuevo producto - Admin | POV Store Uruguay',
  description: 'Crear un nuevo producto.',
};

export default function NewProductPage() {
  return (
    <div className="max-w-[1000px] mx-auto px-4 lg:px-6 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-neutral-900 tracking-tight mb-1">
          Nuevo producto
        </h1>
        <p className="text-sm text-neutral-500">
          Completá los datos para crear un producto.
        </p>
      </div>

      <ProductForm mode="create" />
    </div>
  );
}
