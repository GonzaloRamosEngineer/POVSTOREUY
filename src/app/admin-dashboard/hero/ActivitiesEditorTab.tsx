'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Link2,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import ActivitiesSection, {
  ACTIVITY_COLOR_STYLES,
} from '@/app/homepage/components/ActivitiesSection';
import { adminFetch } from '@/lib/api/adminFetch';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import {
  ActivityCardColor,
  ActivityCardItem,
  DEFAULT_ACTIVITIES_CONFIG,
  HomeActivitiesConfig,
  MAX_ACTIVITY_ITEMS,
  VALID_ACTIVITY_COLORS,
} from '@/lib/hero/heroConfig';

interface ActivitiesEditorTabProps {
  activities: HomeActivitiesConfig;
  onChange: (next: HomeActivitiesConfig) => void;
}

interface DestinationOption {
  label: string;
  href: string;
  group: 'kits' | 'products' | 'sections';
}

const STATIC_DESTINATIONS: DestinationOption[] = [
  { label: 'Sección de Kits en Home', href: '#packs-section', group: 'sections' },
  { label: 'Catálogo de Accesorios', href: '/accessories', group: 'sections' },
];

export default function ActivitiesEditorTab({
  activities,
  onChange,
}: ActivitiesEditorTabProps) {
  const safeActivities = activities || DEFAULT_ACTIVITIES_CONFIG;
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [destinations, setDestinations] = useState<DestinationOption[]>(STATIC_DESTINATIONS);

  // Cargar kits y productos activos desde Supabase para el selector de destino
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from('products')
          .select('id, slug, name, packs, is_accessory, is_active')
          .eq('is_active', true)
          .order('name', { ascending: true });

        if (error || !data || !mounted) return;

        const kitOpts: DestinationOption[] = [];
        const prodOpts: DestinationOption[] = [];

        data.forEach((p: any) => {
          const slug = p.slug && p.slug.trim() ? p.slug.trim() : p.id;
          if (!p.is_accessory) {
            prodOpts.push({
              label: `${p.name} (página principal)`,
              href: `/products/${slug}`,
              group: 'products',
            });
          }

          let parsedPacks: any[] = [];
          if (typeof p.packs === 'string') {
            try {
              parsedPacks = JSON.parse(p.packs);
            } catch {}
          } else if (Array.isArray(p.packs)) {
            parsedPacks = p.packs;
          }

          parsedPacks.forEach((pack) => {
            if (!pack?.id || !pack?.name) return;
            kitOpts.push({
              label: `${p.name} — ${pack.name}`,
              href: `/products/${slug}?pack=${pack.id}`,
              group: 'kits',
            });
          });
        });

        setDestinations([...kitOpts, ...prodOpts, ...STATIC_DESTINATIONS]);
      } catch {
        // Silencioso: siempre queda el campo manual + destinos estáticos
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const updateField = <K extends keyof HomeActivitiesConfig>(
    key: K,
    value: HomeActivitiesConfig[K]
  ) => {
    onChange({ ...safeActivities, [key]: value });
  };

  const updateItem = (idx: number, patch: Partial<ActivityCardItem>) => {
    const nextItems = safeActivities.items.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    updateField('items', nextItems);
  };

  const moveItem = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= safeActivities.items.length) return;
    const nextItems = [...safeActivities.items];
    const [moved] = nextItems.splice(idx, 1);
    nextItems.splice(target, 0, moved);
    updateField('items', nextItems);
  };

  const removeItem = (idx: number) => {
    if (safeActivities.items.length <= 1) {
      toast.error('Dejá al menos 1 tarjeta o desactivá la sección.');
      return;
    }
    const nextItems = safeActivities.items.filter((_, i) => i !== idx);
    updateField('items', nextItems);
  };

  const addItem = () => {
    if (safeActivities.items.length >= MAX_ACTIVITY_ITEMS) {
      toast.error(`Podés mostrar hasta ${MAX_ACTIVITY_ITEMS} actividades.`);
      return;
    }
    const presets: Array<{ label: string; color: ActivityCardColor }> = [
      { label: 'Kite y Agua', color: 'ocean' },
      { label: 'Running', color: 'red' },
      { label: 'Bici', color: 'forest' },
      { label: 'Aventura', color: 'amber' },
      { label: 'Viajes', color: 'slate' },
      { label: 'Moto', color: 'charcoal' },
    ];
    const preset = presets[safeActivities.items.length % presets.length];
    const newItem: ActivityCardItem = {
      id: `activity-${Date.now()}`,
      label: preset.label,
      imageUrl: '',
      color: preset.color,
      href: '/products/sjcam-c200',
    };
    updateField('items', [...safeActivities.items, newItem]);
  };

  const handleUploadImage = async (idx: number, itemId: string, file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Subí una imagen JPG, PNG o WebP.');
      return;
    }
    setUploadingId(itemId);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await adminFetch<{ ok: true; mediaUrl: string }>('/api/admin/hero/upload', {
        method: 'POST',
        body: formData,
      });
      updateItem(idx, { imageUrl: res.mediaUrl });
      toast.success('Foto subida y optimizada. Recordá guardar los cambios.');
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo subir la imagen.');
    } finally {
      setUploadingId(null);
    }
  };

  const kitOptions = destinations.filter((d) => d.group === 'kits');
  const productOptions = destinations.filter((d) => d.group === 'products');
  const sectionOptions = destinations.filter((d) => d.group === 'sections');

  return (
    <div className="space-y-6">
      {/* VISTA PREVIA EN VIVO */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-red-600" />
            <span className="text-sm font-semibold text-neutral-900">
              Vista previa en vivo — Comprá por actividad
            </span>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={safeActivities.enabled}
              onChange={(e) => updateField('enabled', e.target.checked)}
              className="w-4 h-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
            />
            <span className="text-xs font-semibold text-neutral-700">
              Mostrar sección en la Home
            </span>
          </label>
        </div>

        <div className="p-4 sm:p-5 bg-[#F9F9F9]">
          {safeActivities.enabled ? (
            <ActivitiesSection config={safeActivities} compact />
          ) : (
            <div className="py-10 text-center text-sm text-neutral-500 bg-white rounded-xl border border-dashed border-neutral-300">
              Sección desactivada. Activá el switch arriba para mostrarla en la Home.
            </div>
          )}
        </div>
      </div>

      {/* TEXTOS DE ENCABEZADO */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
        <h3 className="text-sm font-bold text-neutral-900">Encabezado de la sección</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Antetítulo (eyebrow)
            </label>
            <input
              type="text"
              value={safeActivities.eyebrow}
              onChange={(e) => updateField('eyebrow', e.target.value)}
              maxLength={60}
              placeholder="Comprá por actividad"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Título principal
            </label>
            <input
              type="text"
              value={safeActivities.title}
              onChange={(e) => updateField('title', e.target.value)}
              maxLength={80}
              placeholder="¿Qué vas a grabar hoy?"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Subtítulo
            </label>
            <input
              type="text"
              value={safeActivities.subtitle}
              onChange={(e) => updateField('subtitle', e.target.value)}
              maxLength={160}
              placeholder="Elegí tu disciplina y te llevamos directo al kit ideal."
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
            />
          </div>
        </div>
      </div>

      {/* TARJETAS DE ACTIVIDADES */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-neutral-900">
              Tarjetas de actividades ({safeActivities.items.length}/{MAX_ACTIVITY_ITEMS})
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Recomendado: 4 tarjetas (grilla 2×2 en celu y 4 en PC) o 6 tarjetas (2×3 en celu y 6 en PC). Fotos cuadradas o 4:3 lucen mejor.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            disabled={safeActivities.items.length >= MAX_ACTIVITY_ITEMS}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Agregar actividad
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {safeActivities.items.map((item, idx) => {
            const isUploading = uploadingId === item.id;
            const matchesPreset = destinations.some((d) => d.href === item.href);

            return (
              <div
                key={item.id}
                className="rounded-xl border border-neutral-200 p-4 space-y-3.5 bg-neutral-50/50"
              >
                {/* Header tarjeta */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">
                    Actividad #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      title="Subir"
                      className="p-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === safeActivities.items.length - 1}
                      title="Bajar"
                      className="p-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:text-neutral-900 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      title="Eliminar"
                      className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Nombre */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Nombre en la barra inferior
                  </label>
                  <input
                    type="text"
                    value={item.label}
                    onChange={(e) => updateItem(idx, { label: e.target.value })}
                    maxLength={40}
                    placeholder="Ej: Moto y Bici"
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                  />
                </div>

                {/* Foto */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Foto de la actividad
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-neutral-300 hover:border-neutral-400 text-xs font-semibold text-neutral-800 cursor-pointer flex-shrink-0">
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5 text-red-600" />
                      )}
                      <span>{isUploading ? 'Subiendo...' : 'Subir foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadImage(idx, item.id, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={item.imageUrl}
                      onChange={(e) => updateItem(idx, { imageUrl: e.target.value })}
                      placeholder="https://... (o subí desde tu PC/celu)"
                      className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                    />
                  </div>
                </div>

                {/* Color de barra */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Color de la barra inferior
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {VALID_ACTIVITY_COLORS.map((colorKey) => {
                      const c = ACTIVITY_COLOR_STYLES[colorKey];
                      const active = item.color === colorKey;
                      return (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => updateItem(idx, { color: colorKey })}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                            active
                              ? 'border-neutral-900 bg-white text-neutral-900 ring-2 ring-neutral-900/15'
                              : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: c.swatch }}
                          />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Destino / Kit recomendado */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
                    <Link2 className="w-3.5 h-3.5 text-neutral-500" />
                    <span>Kit o producto recomendado al hacer clic</span>
                  </label>
                  <select
                    value={matchesPreset ? item.href : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        updateItem(idx, { href: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs font-medium bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                  >
                    {kitOptions.length > 0 && (
                      <optgroup label="Kits recomendados">
                        {kitOptions.map((opt) => (
                          <option key={opt.href} value={opt.href}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {productOptions.length > 0 && (
                      <optgroup label="Cámaras / Productos">
                        {productOptions.map((opt) => (
                          <option key={opt.href} value={opt.href}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="Secciones de la tienda">
                      {sectionOptions.map((opt) => (
                        <option key={opt.href} value={opt.href}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                    {!matchesPreset && (
                      <option value="__custom__">Link personalizado ({item.href})</option>
                    )}
                  </select>
                  <input
                    type="text"
                    value={item.href}
                    onChange={(e) => updateItem(idx, { href: e.target.value })}
                    placeholder="/products/sjcam-c200?pack=..."
                    className="w-full px-3 py-1.5 text-[11px] font-mono text-neutral-600 bg-white border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
