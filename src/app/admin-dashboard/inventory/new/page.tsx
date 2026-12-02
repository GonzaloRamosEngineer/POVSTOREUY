import type { Metadata } from 'next';
import ProductForm from '../components/ProductForm';

export const metadata: Metadata = {
  title: 'Nuevo producto - Admin | POV Store Uruguay',
  description: 'Crear un nuevo producto.',
};

export default function NewProductPage() {
  return <ProductForm mode="create" />;
}
