import type { Metadata } from 'next';
import ProductForm from '../components/ProductForm';

export const metadata: Metadata = {
  title: 'Editar producto - Admin | POV Store Uruguay',
  description: 'Editar un producto.',
};

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="max-w-[1000px] mx-auto px-4 lg:px-6 py-6 sm:py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-neutral-900 tracking-tight mb-1">
          Editar producto
        </h1>
        <p className="text-sm text-neutral-500">
          Actualizá propiedades, stock y publicación.
        </p>
      </div>

      <ProductForm mode="edit" productId={id} />
    </div>
  );
}
