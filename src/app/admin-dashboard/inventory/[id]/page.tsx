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

  return <ProductForm mode="edit" productId={id} />;
}
