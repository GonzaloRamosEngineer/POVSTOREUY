import type { Metadata } from 'next';
import HeroEditorInteractive from './HeroEditorInteractive';

export const metadata: Metadata = {
  title: 'Banner de Portada (Hero) - Admin POV Store Uruguay',
  description:
    'Editá la imagen o video de fondo, título, subtítulo y botón principal de la portada de POV Store Uruguay.',
};

export default function AdminHeroPage() {
  return <HeroEditorInteractive />;
}
