'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import { adminFetch, AdminFetchError } from '@/lib/api/adminFetch';
import { toast } from 'react-hot-toast';
import { computePackEffectiveStock, buildProductsLookup } from '@/lib/packs/computePackStock';
import { parseVideoSource } from '@/lib/hero/heroConfig';
import {
  BADGE_COLOR_PRESETS,
  isValidBadgeVariant,
  resolveBadgePresentation,
} from '@/lib/pricing/badgeStyle';
import ImageFramingModal from './ImageFramingModal';

type Mode = 'create' | 'edit';
type SimpleProduct = { id: string; name: string; stock_count?: number | null; is_active?: boolean };

type StoryBlock =
| { type: 'full_video'; video_url: string; title?: string; subtitle?: string; text_color?: 'light' | 'dark' }
| { type: 'image_left'; image_url: string; title: string; description: string }
| { type: 'image_right'; image_url: string; title: string; description: string }
| { type: 'banner'; image_url: string; title?: string; text_color?: 'light' | 'dark' };

type TechSpec = { label: string; value: string };
type FAQItem = { question: string; answer: string };

type ColorVariant = {
id: string;
name: string;
hex: string;
images: string[];
stock: number;
};

type PackBadge = {
text: string;
variant: string;
};

type PackComponentRole = 'primary' | 'component';

type ProductPackComponent = {
id: string;
product_id: string;
quantity: number;
role: PackComponentRole;
};

type ProductPack = {
id: string;
name: string;
tagline: string;
price: number;
original_price: number | null;
cash_price: number | null; // NUEVO: Precio Transferencia del KIT
card_price: number | null; // NUEVO: Precio Tarjeta del KIT
includes: string[];
images: string[];
video_url?: string | null;
video_first?: boolean;
video_position?: number | null;
show_on_home?: boolean;
featured_in_menu?: boolean;
stock?: number;
badge?: PackBadge;

// Contrato packs (2B.2 base): estado/modelo interno
status?: 'draft' | 'active' | string;
is_active?: boolean;
publicable?: boolean;
version?: number | null;
components?: ProductPackComponent[];
};

type ProductReview = {
id: string;
customer_name_manual: string;
rating: number;
review_text: string;
is_verified_purchase: boolean;
review_images_gallery: string[];
};

type ProductPayload = {
name: string;
slug: string;
model: string;
description: string;
price: number;
original_price: number | null;
cash_price: number | null;
card_price: number | null;
image_url: string;
gallery: string[];
video_url: string | null;
stock_count: number;
features: string[];
badge: string | null;
is_active: boolean;
is_outlet: boolean;
is_accessory: boolean;
colors: ColorVariant[];
addon_ids: string[];
show_on_home: boolean;
story_content: StoryBlock[];
tech_specs: Record<string, string>;
faq_content: FAQItem[];
packs: ProductPack[];
reviews: ProductReview[];
shipping_info: string;
warranty_info: string;
payment_info: string;
};

function normalizePackForForm(rawPack: any): ProductPack {
const badge =
    typeof rawPack?.badge === 'string'
    ? { text: rawPack.badge, variant: 'red' as const }
    : rawPack?.badge && typeof rawPack.badge === 'object'
        ? {
            text: String(rawPack.badge.text || ''),
            variant: isValidBadgeVariant(rawPack.badge.variant)
            ? String(rawPack.badge.variant).trim()
            : 'red',
        }
        : { text: '', variant: 'red' as const };

const normalizedComponents: ProductPackComponent[] = Array.isArray(rawPack?.components)
    ? rawPack.components
        .map((c: any, idx: number) => {
        const productId = String(c?.product_id || '').trim();
        const role: PackComponentRole = c?.role === 'primary' ? 'primary' : 'component';
        const quantityRaw = Number(c?.quantity ?? 1);
        const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? Math.trunc(quantityRaw) : 1;
        if (!productId) return null;
        return {
            id: String(c?.id || `cmp-${idx}-${productId}`),
            product_id: productId,
            quantity,
            role,
        };
        })
        .filter(Boolean) as ProductPackComponent[]
    : [];

const versionRaw = rawPack?.version;
const version = versionRaw == null || versionRaw === '' ? null : Number.isFinite(Number(versionRaw)) ? Math.trunc(Number(versionRaw)) : null;

return {
    id: String(rawPack?.id || generateUUID()),
    name: String(rawPack?.name || ''),
    tagline: String(rawPack?.tagline || ''),
    price: Number(rawPack?.price || 0),
    original_price: rawPack?.original_price != null ? Number(rawPack.original_price) : null,
    cash_price: rawPack?.cash_price != null ? Number(rawPack.cash_price) : null,
    card_price: rawPack?.card_price != null ? Number(rawPack.card_price) : null,
    includes: Array.isArray(rawPack?.includes) ? rawPack.includes.map((x: any) => String(x)) : [],
    images: Array.isArray(rawPack?.images) ? rawPack.images.map((x: any) => String(x)).filter(Boolean) : [],
    video_url: typeof rawPack?.video_url === 'string' && rawPack.video_url.trim() ? rawPack.video_url.trim() : null,
    video_first: Boolean(rawPack?.video_first),
    video_position:
      rawPack?.video_position != null && Number.isFinite(Number(rawPack.video_position))
        ? Math.max(0, Math.trunc(Number(rawPack.video_position)))
        : rawPack?.video_first
          ? 0
          : null,
    show_on_home: Boolean(rawPack?.show_on_home),
    featured_in_menu: Boolean(rawPack?.featured_in_menu),
    // stock de packs es derivado (ver src/lib/packs/computePackStock.ts). Se mantiene en el shape
    // para retrocompatibilidad de tipos, pero el valor real proviene del cómputo en render.
    stock: 0,
    badge,
    status: rawPack?.status ? String(rawPack.status) : undefined,
    is_active: rawPack?.is_active !== undefined ? Boolean(rawPack.is_active) : undefined,
    publicable: rawPack?.publicable !== undefined ? Boolean(rawPack.publicable) : undefined,
    version,
    components: normalizedComponents,
};
}



function serializePackForSubmit(rawPack: any): Record<string, any> {
const pack = normalizePackForForm(rawPack);

const components = Array.isArray(pack.components)
    ? pack.components
        .map((c) => ({
        product_id: String(c.product_id || '').trim(),
        quantity: Number.isFinite(Number(c.quantity)) && Number(c.quantity) > 0 ? Math.trunc(Number(c.quantity)) : 1,
        role: c.role === 'primary' ? 'primary' : 'component',
        }))
        .filter((c) => c.product_id)
    : [];

return {
    id: pack.id,
    name: pack.name,
    tagline: pack.tagline,
    price: Number(pack.price || 0),
    original_price: pack.original_price != null ? Number(pack.original_price) : null,
    cash_price: pack.cash_price != null ? Number(pack.cash_price) : null,
    card_price: pack.card_price != null ? Number(pack.card_price) : null,
    includes: Array.isArray(pack.includes) ? pack.includes.map((x) => String(x).trim()).filter(Boolean) : [],
    images: Array.isArray(pack.images) ? pack.images.map((x) => String(x).trim()).filter(Boolean) : [],
    video_url: typeof pack.video_url === 'string' && pack.video_url.trim() ? pack.video_url.trim() : null,
    video_first: pack.video_position != null ? pack.video_position === 0 : Boolean(pack.video_first),
    video_position:
      pack.video_position != null && Number.isFinite(Number(pack.video_position))
        ? Math.max(0, Math.trunc(Number(pack.video_position)))
        : pack.video_first
          ? 0
          : null,
    show_on_home: Boolean(pack.show_on_home),
    featured_in_menu: Boolean(pack.featured_in_menu),
    // pack.stock NO se persiste: el stock del kit es derivado de los componentes.
    badge: pack.badge ? { text: String(pack.badge.text || ''), variant: pack.badge.variant || 'red' } : { text: '', variant: 'red' },
    status: pack.status || undefined,
    is_active: pack.is_active,
    publicable: pack.publicable,
    version: pack.version != null && Number.isFinite(Number(pack.version)) ? Math.trunc(Number(pack.version)) : undefined,
    components,
  };
}

function formatPackValidationIssue(issue: any): string {
const code = String(issue?.code || 'UNKNOWN');
const packIndex = issue?.packIndex != null ? Number(issue.packIndex) : null;
const componentIndex = issue?.componentIndex != null ? Number(issue.componentIndex) : null;
const packRef = issue?.packId ? `pack ${issue.packId}` : (packIndex != null ? `pack #${packIndex + 1}` : 'pack');

if (code === 'PACK_COMPONENT_INVALID_PRODUCT_ID') {
    return `${packRef}: componente${componentIndex != null ? ` #${componentIndex + 1}` : ''} con product_id inválido.`;
}
if (code === 'PACK_COMPONENT_INVALID_QUANTITY') {
    return `${packRef}: componente${componentIndex != null ? ` #${componentIndex + 1}` : ''} con cantidad inválida (debe ser entero > 0).`;
}
if (code === 'PACK_COMPONENT_INVALID_ROLE') {
    return `${packRef}: componente${componentIndex != null ? ` #${componentIndex + 1}` : ''} con rol inválido.`;
}
if (code === 'PACK_PRIMARY_COUNT_INVALID') {
    return `${packRef}: debe tener exactamente un componente primary.`;
}
if (code === 'PACK_COMPONENTS_REQUIRED') {
    return `${packRef}: debe incluir al menos un componente.`;
}
if (code === 'PACK_MISSING_ID') {
    return `${packRef}: falta id del pack.`;
}

if (issue?.message) return `${packRef}: ${String(issue.message)}`;
return `${packRef}: error de validación (${code}).`;
}

function formatAdminSaveError(err: any): string {
const codeOrError = String(err?.error || '').trim();

if (codeOrError === 'Invalid pack contract') {
    const details = Array.isArray(err?.details) ? err.details : [];
    if (details.length === 0) return 'No se pudo guardar: contrato de pack inválido.';
    const messages = details.slice(0, 6).map((d: any) => `• ${formatPackValidationIssue(d)}`);
    const suffix = details.length > 6 ? `
• ... y ${details.length - 6} error(es) más.` : '';
    return `No se pudo guardar el producto por validaciones de packs:
${messages.join('\n')}${suffix}`;
}

if (codeOrError === 'PACK_COMPONENT_NOT_FOUND') {
    const pid = err?.details?.product_id ? String(err.details.product_id) : 'desconocido';
    return `No se puede publicar: el componente ${pid} no existe.`;
}

if (codeOrError === 'PACK_COMPONENT_INACTIVE') {
    const pid = err?.details?.product_id ? String(err.details.product_id) : 'desconocido';
    return `No se puede publicar: el componente ${pid} está inactivo.`;
}

return codeOrError || 'Error al guardar';
}

function serializePacksForSubmit(packs: ProductPack[]) {
return (packs || []).map((pack) => serializePackForSubmit(pack));
}


// Generador de ID únicos seguro
function generateUUID() {
if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
}
return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c == 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
});
}

// Convertidor automático de Slug (URL amigable)
function generateSlug(text: string) {
return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

// --- COMPONENTE ACORDEÓN DESPLEGABLE ---
const FormAccordion = ({
title,
icon,
defaultOpen = false,
children,
isDark = false,
}: {
title: string;
icon: React.ReactNode;
defaultOpen?: boolean;
children: React.ReactNode;
isDark?: boolean;
}) => {
const [isOpen, setIsOpen] = useState(defaultOpen);

const containerClass = isDark
    ? 'bg-gray-900 border-gray-700 text-white shadow-xl'
    : 'bg-white border-gray-200 shadow-sm';
const headerClass = isDark
    ? 'bg-gray-800 hover:bg-gray-700 border-gray-700'
    : 'bg-gray-50 hover:bg-gray-100 border-gray-100';
const titleClass = isDark ? 'text-gray-200' : 'text-gray-800';

return (
    <div className={`rounded-xl border overflow-hidden transition-all duration-300 ${containerClass}`}>
    <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-4 sm:p-5 transition-colors border-b ${headerClass} ${
        !isOpen ? 'border-b-transparent' : ''
        }`}
    >
        <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${titleClass}`}>
        <span className="text-base leading-none">{icon}</span> {title}
        </h3>
        <Icon
        name="ChevronDownIcon"
        size={18}
        className={`transition-transform duration-300 ${isDark ? 'text-gray-400' : 'text-gray-500'} ${
            isOpen ? 'rotate-180' : ''
        }`}
        />
    </button>

    {isOpen && (
        <div className="p-4 sm:p-6 animate-in fade-in slide-in-from-top-2 duration-300">{children}</div>
    )}
    </div>
);
};

// --- MINI EDITOR DE TEXTO ---
const FormattedTextarea = ({
label,
emoji,
value,
onChange,
placeholder,
}: {
label: string;
emoji: string;
value: string;
onChange: (val: string) => void;
placeholder: string;
}) => {
const handleFormat = (tag: string) => {
    const textarea = document.getElementById(`textarea-${label.replace(/\s+/g, '-')}`) as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.substring(start, end);

    if (!selected) {
    toast.error('Primero seleccioná la palabra que querés formatear con el mouse.');
    return;
}

    const before = value.substring(0, start);
    const after = value.substring(end, value.length);

    let formatted = '';
    if (tag === 'bold') formatted = `<b>${selected}</b>`;
    if (tag === 'italic') formatted = `<i>${selected}</i>`;

    onChange(`${before}${formatted}${after}`);
};

return (
    <div>
    <label className="block text-[10px] sm:text-xs font-bold uppercase text-gray-500 mb-1 flex items-center gap-2">
        <span className="text-sm">{emoji}</span> {label}
    </label>
    <div className="border border-gray-200 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all bg-white">
        <div className="bg-gray-50 border-b border-gray-200 px-2 py-1.5 flex gap-1">
        <button
            type="button"
            onClick={() => handleFormat('bold')}
            className="px-3 py-1 text-xs font-black hover:bg-gray-200 rounded transition-colors text-gray-700"
            title="Poner en Negrita"
        >
            B
        </button>
        <button
            type="button"
            onClick={() => handleFormat('italic')}
            className="px-3 py-1 text-xs italic font-serif hover:bg-gray-200 rounded transition-colors text-gray-700"
            title="Poner en Cursiva"
        >
            I
        </button>
        </div>
        <textarea
        id={`textarea-${label.replace(/\s+/g, '-')}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-3 text-sm h-24 outline-none resize-y"
        placeholder={placeholder}
        />
    </div>
    </div>
);
};

// --- GESTOR UNIFICADO DE FOTOS + VIDEO POR PACK (DRAG & DROP + ENCUADRE) ---
type UnifiedPackMediaItem =
  | { kind: 'image'; url: string; imageIndex: number }
  | { kind: 'video'; url: string };

const PackGalleryEditor = ({
images,
onChange,
onUpload,
videoUrl,
videoPosition,
onVideoPositionChange,
onRemoveVideo,
}: {
images: string[];
onChange: (newImages: string[]) => void;
onUpload: (file: File) => Promise<string>;
videoUrl?: string | null;
videoPosition?: number | null;
onVideoPositionChange?: (pos: number) => void;
onRemoveVideo?: () => void;
}) => {
const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
const [framingImageIdx, setFramingImageIdx] = useState<number | null>(null);

const hasVideo = Boolean(videoUrl && videoUrl.trim());
const clampedVideoPos = hasVideo
  ? Math.max(0, Math.min(images.length, videoPosition != null ? videoPosition : Math.min(1, images.length)))
  : -1;

// Construimos lista unificada de fotos + video para arrastrar en cualquier posición
const unifiedItems: UnifiedPackMediaItem[] = [];
for (let i = 0; i <= images.length; i++) {
  if (hasVideo && i === clampedVideoPos) {
    unifiedItems.push({ kind: 'video', url: videoUrl!.trim() });
  }
  if (i < images.length) {
    unifiedItems.push({ kind: 'image', url: images[i], imageIndex: i });
  }
}

const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (!files || files.length === 0) return;

    const newUrls: string[] = [];
    for (const file of files) {
    if (file.type.startsWith('image/')) {
        const url = await onUpload(file);
        newUrls.push(url);
    }
    }
    if (newUrls.length > 0) {
      onChange([...images, ...newUrls]);
    }
};

const moveUnifiedItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const next = [...unifiedItems];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);

    const nextImages: string[] = [];
    let nextVideoPos = -1;
    next.forEach((item) => {
      if (item.kind === 'video') {
        nextVideoPos = nextImages.length;
      } else {
        nextImages.push(item.url);
      }
    });

    onChange(nextImages);
    if (hasVideo && nextVideoPos >= 0 && onVideoPositionChange) {
      onVideoPositionChange(nextVideoPos);
    }
};

return (
    <div
    onDragOver={(e) => e.preventDefault()}
    onDrop={handleFileDrop}
    className="border-2 border-dashed border-neutral-200 rounded-xl p-3.5 bg-white hover:bg-neutral-50/50 transition-colors"
    >
    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
        {unifiedItems.map((item, idx) => {
        const isFirstPhoto = item.kind === 'image' && item.imageIndex === 0;
        return (
        <div
            key={item.kind === 'video' ? 'pack-video-tile' : `${item.url}-${item.imageIndex}`}
            draggable
            onDragStart={(e) => {
            e.stopPropagation();
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', idx.toString());
            }}
            onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragOverIdx(idx);
            }}
            onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dragOverIdx === idx) setDragOverIdx(null);
            }}
            onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragOverIdx(null);
            const draggedIdxStr = e.dataTransfer.getData('text/plain');
            if (draggedIdxStr) {
                const fromIdx = parseInt(draggedIdxStr, 10);
                if (!isNaN(fromIdx) && fromIdx !== idx) moveUnifiedItem(fromIdx, idx);
            }
            }}
            className={`relative aspect-square rounded-xl overflow-hidden border cursor-move group transition-all ${
              item.kind === 'video'
                ? 'border-neutral-900 bg-neutral-900'
                : 'border-neutral-200 bg-white'
            } ${dragOverIdx === idx ? 'ring-2 ring-sky-500 scale-95 opacity-60' : ''}`}
        >
            {/* Número de orden en galería */}
            <span className="absolute top-1 left-1 z-20 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold leading-none">
              #{idx + 1}
            </span>

            {item.kind === 'video' ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-white gap-1 p-2 pointer-events-none">
                <span className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center shadow">
                  <Icon name="PlayIcon" size={16} className="text-white ml-0.5" variant="solid" />
                </span>
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-white/90">
                  Video
                </span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} className="w-full h-full object-contain p-0.5 pointer-events-none" alt="Pack preview" />
            )}

            {isFirstPhoto && (
            <div className="absolute bottom-0 left-0 w-full bg-neutral-900/85 backdrop-blur-md text-white text-[8px] font-bold py-0.5 uppercase tracking-wider text-center z-10 pointer-events-none">
                ⭐ Portada Home
            </div>
            )}

            {item.kind === 'image' && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setFramingImageIdx(item.imageIndex);
                }}
                className="absolute bottom-5 right-1 z-20 px-1.5 py-0.5 rounded-md bg-white/95 hover:bg-neutral-900 text-neutral-800 hover:text-white border border-neutral-300 text-[9px] font-bold shadow-sm opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                title="Encuadrar en Zona Segura"
              >
                Encuadrar
              </button>
            )}

            <button
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (item.kind === 'video') {
                  onRemoveVideo?.();
                } else {
                  onChange(images.filter((_, i) => i !== item.imageIndex));
                }
            }}
            className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20"
            type="button"
            title={item.kind === 'video' ? 'Quitar video' : 'Eliminar foto'}
            >
            <Icon name="XMarkIcon" size={11} />
            </button>
        </div>
        );
        })}

        <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 rounded-xl cursor-pointer hover:border-neutral-500 hover:text-neutral-700 transition-all text-neutral-400">
        <Icon name="PlusIcon" size={22} />
        <span className="text-[9px] font-semibold mt-0.5">Subir</span>
        <input
            type="file"
            multiple
            className="hidden"
            accept="image/*"
            onChange={async (e) => {
            if (!e.target.files) return;
            const urls = await Promise.all(Array.from(e.target.files).map(onUpload));
            onChange([...images, ...urls]);
            }}
        />
        </label>
    </div>
    <p className="text-[10px] text-neutral-400 mt-2.5 text-center font-medium">
        Arrastrá fotos o el video para elegir el orden exacto en la ficha · Tocá <strong>Encuadrar</strong> en cualquier foto para ajustarla a la Zona Segura.
    </p>

    {framingImageIdx !== null && images[framingImageIdx] && (
      <ImageFramingModal
        imageUrl={images[framingImageIdx]}
        title={`Encuadrar foto #${framingImageIdx + 1} del kit`}
        onClose={() => setFramingImageIdx(null)}
        onSave={async (framedFile) => {
          const newUrl = await onUpload(framedFile);
          const nextImages = [...images];
          nextImages[framingImageIdx] = newUrl;
          onChange(nextImages);
        }}
      />
    )}
    </div>
);
};

const ImageUploader = ({
onUpload,
previewUrl,
label,
onRemove,
showSafeZone = false,
}: {
onUpload: (file: File) => Promise<void>;
previewUrl?: string;
label: string;
onRemove?: () => void;
showSafeZone?: boolean;
}) => {
const [uploading, setUploading] = useState(false);
const [guideVisible, setGuideVisible] = useState(showSafeZone);
const [framingOpen, setFramingOpen] = useState(false);

const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    setUploading(true);
    try {
    await onUpload(e.target.files[0]);
  } catch (error) {
    console.error(error);
    toast.error('Error al subir');
  } finally {
    setUploading(false);
  }
};

return (
    <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs group h-full flex flex-col">
    <div className="flex items-center justify-between gap-2 mb-2">
        {label && <label className="block text-[10px] sm:text-xs font-bold uppercase text-neutral-500">{label}</label>}
        {showSafeZone && previewUrl && !previewUrl.endsWith('.mp4') && (
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => setFramingOpen(true)}
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors"
                >
                    Encuadrar
                </button>
                <button
                    type="button"
                    onClick={() => setGuideVisible((v) => !v)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors ${
                        guideVisible
                            ? 'bg-neutral-900 text-white border-neutral-900'
                            : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100'
                    }`}
                >
                    {guideVisible ? 'Ocultar guía' : 'Ver guía'}
                </button>
            </div>
        )}
    </div>
    {previewUrl ? (
        <div className="relative w-full aspect-square bg-white rounded-xl overflow-hidden border border-neutral-200">
        {previewUrl.endsWith('.mp4') ? (
            <video src={previewUrl} className="w-full h-full object-cover" muted />
        ) : (
            <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
        )}

        {/* Guía visual de Zona Segura para encuadrar el producto sin que las etiquetas lo tapen */}
        {showSafeZone && guideVisible && !previewUrl.endsWith('.mp4') && (
            <div className="pointer-events-none absolute inset-0 z-10">
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full bg-red-600/85 text-white text-[9px] font-extrabold uppercase">
                    % OFF
                </span>
                <span className="absolute top-1.5 right-9 px-1.5 py-0.5 rounded-full bg-neutral-900/80 text-white text-[9px] font-extrabold uppercase">
                    Badge
                </span>
                <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-neutral-950/85 text-white text-[9px] font-extrabold uppercase">
                    Ahorrás $U
                </span>
                <div className="absolute inset-x-4 top-9 bottom-8 rounded-lg border-2 border-dashed border-sky-500/75 bg-sky-500/[0.04] flex items-end justify-center pb-1">
                    <span className="px-1.5 py-0.5 rounded bg-sky-600/90 text-white text-[9px] font-bold uppercase tracking-wider">
                        Zona segura del producto
                    </span>
                </div>
            </div>
        )}

        {onRemove && (
            <button
            onClick={onRemove}
            className="absolute top-1.5 right-1.5 z-20 bg-red-600 text-white p-1 rounded-full shadow hover:bg-red-700 transition-colors"
            type="button"
            title="Quitar imagen"
            >
            <Icon name="TrashIcon" size={14} />
            </button>
        )}
        </div>
    ) : (
        <label
        className={`relative w-full aspect-square rounded-xl border-2 border-dashed ${
            uploading ? 'border-blue-400 bg-blue-50' : 'border-neutral-300 hover:border-neutral-500 hover:bg-neutral-50'
        } flex flex-col items-center justify-center gap-1.5 p-3 text-center cursor-pointer transition-colors`}
        >
        {uploading ? (
            <Icon name="ArrowPathIcon" size={24} className="text-blue-500 animate-spin" />
        ) : (
            <>
              <Icon name="PhotoIcon" size={28} className="text-neutral-300" />
              {showSafeZone && (
                <span className="text-[10px] font-medium text-neutral-400 leading-snug">
                  1:1 · 1200×1200 px<br />Fondo limpio · Optimización auto
                </span>
              )}
            </>
        )}
        <input type="file" accept="image/*,video/mp4" onChange={handleFileChange} className="hidden" disabled={uploading} />
        </label>
    )}
    {showSafeZone && (
        <p className="mt-2 text-[11px] text-neutral-500 leading-snug">
            <strong>Recomendado:</strong> cuadrada 1:1 (1200×1200 px, JPG/PNG/WebP). Usá <strong>Encuadrar</strong> para ajustar tamaño, posición y fondo dentro de la Zona Segura.
        </p>
    )}
    {framingOpen && previewUrl && (
        <ImageFramingModal
            imageUrl={previewUrl}
            title="Encuadrar portada principal"
            onClose={() => setFramingOpen(false)}
            onSave={async (framedFile) => {
                await onUpload(framedFile);
            }}
        />
    )}
    </div>
);
};

function generateFileName(originalName: string) {
const fileExt = originalName.split('.').pop();
return `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
}

function parseFeatures(v: string) {
return v.split('\n').map((x) => x.trim()).filter(Boolean);
}

function stringifyFeatures(arr: string[]) {
return (arr || []).join('\n');
}

function VideoSourceField({
  label,
  helperText,
  value,
  onChange,
  onUploadFile,
}: {
  label: string;
  helperText?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onUploadFile: (file: File) => Promise<string>;
}) {
  const [uploading, setUploading] = useState(false);
  const parsed = parseVideoSource(value);

  const badgeLabel =
    parsed.kind === 'instagram'
      ? 'Instagram Reel'
      : parsed.kind === 'youtube'
      ? 'YouTube'
      : parsed.kind === 'video'
      ? 'Video MP4/WebM'
      : null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      toast.error('Subí un archivo de video MP4 o WebM.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error('El video supera los 20 MB. Comprimilo o pegá un link de YouTube / Instagram Reel.');
      return;
    }
    setUploading(true);
    try {
      const url = await onUploadFile(file);
      onChange(url);
      toast.success('Video subido correctamente.');
    } catch (err: any) {
      toast.error(err?.message || 'No se pudo subir el video.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="rounded-xl bg-gray-50 border border-gray-200 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-[11px] font-black uppercase text-gray-700">
            {label}
          </label>
          {helperText && (
            <p className="text-[11px] text-gray-500 mt-0.5">{helperText}</p>
          )}
        </div>
        {badgeLabel && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            ✓ {badgeLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <label
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-gray-300 hover:border-gray-400 text-xs font-bold text-gray-800 cursor-pointer flex-shrink-0 ${
            uploading ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <span>{uploading ? 'Subiendo...' : 'Subir MP4/WebM'}</span>
          <input
            type="file"
            accept="video/mp4,video/webm"
            className="hidden"
            disabled={uploading}
            onChange={handleFile}
          />
        </label>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="O pegá un link: Instagram Reel, YouTube Shorts o URL MP4"
          className="flex-1 min-w-[180px] px-3 py-2 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20"
        />

        {value.trim() && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2.5 py-2 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 text-xs font-bold flex-shrink-0"
          >
            Quitar
          </button>
        )}
      </div>
    </div>
  );
}

export default function ProductForm({ mode, productId }: { mode: Mode; productId?: string }) {
const router = useRouter();
const supabase = useMemo(() => getSupabaseBrowserClient(), []);

const [loading, setLoading] = useState(mode === 'edit');
const [saving, setSaving] = useState(false);
const [errorMsg, setErrorMsg] = useState('');
const [allProducts, setAllProducts] = useState<SimpleProduct[]>([]);
const [activeTab, setActiveTab] = useState<'essential' | 'packs' | 'extras'>('essential');
const [expandedPackId, setExpandedPackId] = useState<string | null>(null);
const [packSubTab, setPackSubTab] = useState<'general' | 'media' | 'components'>('general');

const [form, setForm] = useState<ProductPayload>({
    name: '',
    slug: '',
    model: '',
    description: '',
    price: 0,
    original_price: null,
    cash_price: null,
    card_price: null,
    image_url: '',
    gallery: [],
    video_url: null,
    stock_count: 0,
    features: [],
    badge: null,
    is_active: true,
    is_outlet: false,
    is_accessory: false,
    colors: [],
    addon_ids: [],
    show_on_home: true,
    story_content: [],
    tech_specs: {},
    faq_content: [],
    packs: [],
    reviews: [],
    shipping_info: '',
    warranty_info: '',
    payment_info: '',
});

const [featuresText, setFeaturesText] = useState('');
const [specsList, setSpecsList] = useState<TechSpec[]>([]);
const [newColorName, setNewColorName] = useState('');
const [newColorHex, setNewColorHex] = useState('#000000');
const [editingVariantIndex, setEditingVariantIndex] = useState<number | null>(null);

const STANDARD_SPECS = [
    'Resolución Máxima',
    'Estabilización',
    'Resistencia al Agua',
    'Duración Batería',
    'Ángulo de Visión',
    'Sensor',
    'Conectividad',
    'Peso',
];

const uploadToSupabase = async (file: File): Promise<string> => {
    // Subimos por el endpoint admin para optimizar imágenes en servidor (1600px JPEG q82 + caché 1 año).
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (token) {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/products/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.url) {
        throw new Error(payload?.error || 'Error al subir archivo');
      }
      if (payload.optimized && payload.originalBytes && payload.finalBytes) {
        const kbBefore = Math.round(payload.originalBytes / 1024);
        const kbAfter = Math.round(payload.finalBytes / 1024);
        toast.success(`Imagen optimizada (${kbBefore} KB → ${kbAfter} KB)`);
      }
      return String(payload.url);
    }

    // Fallback legacy si no hubiera token en memoria
    const fileName = generateFileName(file.name);
    const { error } = await supabase.storage.from('products').upload(fileName, file, {
      cacheControl: '31536000',
      upsert: false,
    });
    if (error) throw error;
    const { data } = supabase.storage.from('products').getPublicUrl(fileName);
    return data.publicUrl;
};

const orderedSpecs = useMemo(() => {
    return [...specsList].sort((a, b) => {
    const aIsStandard = STANDARD_SPECS.includes(a.label);
    const bIsStandard = STANDARD_SPECS.includes(b.label);
    if (aIsStandard && !bIsStandard) return -1;
    if (!aIsStandard && bIsStandard) return 1;
    return 0;
    });
}, [specsList]);

const updateSpec = (realIdx: number, field: 'label' | 'value', val: string) => {
    const newList = [...specsList];
    newList[realIdx][field] = val;
    setSpecsList(newList);
};

const removeSpec = (realIdx: number) => {
    setSpecsList(specsList.filter((_, i) => i !== realIdx));
};

const addFAQ = () =>
    setForm((s) => ({ ...s, faq_content: [...s.faq_content, { question: '', answer: '' }] }));

const updateFAQ = (idx: number, field: 'question' | 'answer', val: string) => {
    setForm((s) => {
    const newFAQ = [...s.faq_content];
    newFAQ[idx][field] = val;
    return { ...s, faq_content: newFAQ };
    });
};

const removeFAQ = (idx: number) =>
    setForm((s) => ({ ...s, faq_content: s.faq_content.filter((_, i) => i !== idx) }));

// --- LÓGICA DE RESEÑAS MANUALES ---
const addReview = () => {
    const newReview: ProductReview = {
    id: generateUUID(),
    customer_name_manual: '',
    rating: 5,
    review_text: '',
    is_verified_purchase: true,
    review_images_gallery: [],
    };
    setForm((s) => ({ ...s, reviews: [...(s.reviews || []), newReview] }));
};

const updateReview = (idx: number, field: keyof ProductReview, val: any) => {
    setForm((s) => {
    const newReviews = [...(s.reviews || [])];
    newReviews[idx] = { ...newReviews[idx], [field]: val };
    return { ...s, reviews: newReviews };
    });
};

const removeReview = (idx: number) => {
    setForm((s) => ({ ...s, reviews: (s.reviews || []).filter((_, i) => i !== idx) }));
};

const addVariant = () => {
    if (!newColorName) return;
    const newVariant: ColorVariant = {
    id: Math.random().toString(36).substr(2, 9),
    name: newColorName,
    hex: newColorHex,
    images: [],
    stock: 0,
    };
    setForm((s) => ({ ...s, colors: [...s.colors, newVariant] }));
    setNewColorName('');
    setNewColorHex('#000000');
};

const removeVariant = (idx: number) => {
    setForm((s) => ({ ...s, colors: s.colors.filter((_, i) => i !== idx) }));
    if (editingVariantIndex === idx) setEditingVariantIndex(null);
};

const updateVariantStock = (val: number, idx: number) => {
    setForm((s) => {
    const newColors = [...s.colors];
    newColors[idx].stock = val;
    const totalStock = newColors.reduce((acc, c) => acc + (c.stock || 0), 0);
    return { ...s, colors: newColors, stock_count: totalStock > 0 ? totalStock : s.stock_count };
    });
};

const handleVariantImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, variantIdx: number) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const urls: string[] = [];
    for (const file of files) {
    try {
        urls.push(await uploadToSupabase(file));
    } catch (err) {
        console.error(err);
    }
    }
    setForm((s) => {
    const newColors = [...s.colors];
    newColors[variantIdx].images = [...newColors[variantIdx].images, ...urls];
    return { ...s, colors: newColors };
    });
    e.target.value = '';
};

// --- AÑADIR PACK CON NUEVOS PRECIOS ---
const addPack = () => {
    const newPack: ProductPack = normalizePackForForm({
    id: Math.random().toString(36).substr(2, 9),
    name: '',
    tagline: '',
    price: 0,
    original_price: null,
    cash_price: null,
    card_price: null,
    includes: [],
    images: [],
    show_on_home: false,
    featured_in_menu: false,
    stock: 0,
    status: 'draft',
    version: 1,
    components: [],
    badge: {
        text: '',
        variant: 'red',
    },
    });
    setForm((s) => ({ ...s, packs: [...(s.packs || []), newPack] }));
    setExpandedPackId(newPack.id);
};

const updatePack = (idx: number, field: keyof ProductPack, val: any) => {
    setForm((s) => {
    const newPacks = [...s.packs];
    newPacks[idx] = { ...newPacks[idx], [field]: val };
    return { ...s, packs: newPacks };
    });
};

const movePack = (idx: number, direction: -1 | 1) => {
    setForm((s) => {
    const target = idx + direction;
    if (target < 0 || target >= s.packs.length) return s;
    const newPacks = [...s.packs];
    const [moved] = newPacks.splice(idx, 1);
    newPacks.splice(target, 0, moved);
    return { ...s, packs: newPacks };
    });
};

const removePack = (idx: number) => {
    setForm((s) => ({ ...s, packs: (s.packs || []).filter((_, i) => i !== idx) }));
};


const addPackComponent = (packIdx: number) => {
    setForm((s) => {
    const nextPacks = [...(s.packs || [])];
    const target = nextPacks[packIdx];
    if (!target) return s;

    const existing = Array.isArray(target.components) ? [...target.components] : [];
    const hasPrimary = existing.some((c) => c.role === 'primary');

    existing.push({
        id: generateUUID(),
        product_id: '',
        quantity: 1,
        role: hasPrimary ? 'component' : 'primary',
    });

    nextPacks[packIdx] = { ...target, components: existing };
    return { ...s, packs: nextPacks };
    });
};

const updatePackComponent = (
    packIdx: number,
    componentIdx: number,
    field: 'product_id' | 'quantity' | 'role',
    value: string | number,
) => {
    setForm((s) => {
    const nextPacks = [...(s.packs || [])];
    const target = nextPacks[packIdx];
    if (!target) return s;

    const components = Array.isArray(target.components) ? [...target.components] : [];
    const current = components[componentIdx];
    if (!current) return s;

    if (field === 'role') {
        const nextRole = value === 'primary' ? 'primary' : 'component';
        if (nextRole === 'primary') {
        for (let i = 0; i < components.length; i++) {
            components[i] = { ...components[i], role: i === componentIdx ? 'primary' : 'component' };
        }
        } else {
        components[componentIdx] = { ...current, role: 'component' };
        if (!components.some((c, i) => c.role === 'primary' && i !== componentIdx)) {
            components[0] = { ...components[0], role: 'primary' };
        }
        }
    } else if (field === 'quantity') {
        const n = Number(value);
        components[componentIdx] = {
        ...current,
        quantity: Number.isFinite(n) && n > 0 ? Math.trunc(n) : 1,
        };
    } else {
        components[componentIdx] = { ...current, product_id: String(value || '') };
    }

    nextPacks[packIdx] = { ...target, components };
    return { ...s, packs: nextPacks };
    });
};

const removePackComponent = (packIdx: number, componentIdx: number) => {
    setForm((s) => {
    const nextPacks = [...(s.packs || [])];
    const target = nextPacks[packIdx];
    if (!target) return s;

    let components = Array.isArray(target.components) ? [...target.components] : [];
    if (componentIdx < 0 || componentIdx >= components.length) return s;

    const removed = components[componentIdx];
    components = components.filter((_, i) => i !== componentIdx);

    if (components.length > 0 && removed?.role === 'primary' && !components.some((c) => c.role === 'primary')) {
        components[0] = { ...components[0], role: 'primary' };
    }

    nextPacks[packIdx] = { ...target, components };
    return { ...s, packs: nextPacks };
    });
};

useEffect(() => {
    (async () => {
    const { data: prods } = await supabase.from('products').select('id, name, stock_count, is_active').eq('is_active', true);
    if (prods) setAllProducts(prods);

    if (mode === 'edit' && productId) {
        const { data: session } = await supabase.auth.getSession();
        if (!session.session) {
        router.push('/admin-login');
        return;
        }

        try {
        const { product: p } = await adminFetch<{ product: any }>(`/api/admin/products?id=${productId}`);
        const loadedSpecs = p.tech_specs
            ? Object.entries(p.tech_specs).map(([k, v]) => ({ label: k, value: String(v) }))
            : [];

        const { data: reviewsData } = await supabase
            .from('product_reviews')
            .select('*')
            .eq('product_id', productId)
            .order('created_at', { ascending: true });

        const normalizedPacks = Array.isArray(p.packs)
            ? p.packs.map((pack: any) => normalizePackForForm(pack))
            : [];

        setForm({
            ...p,
            slug: p.slug || '',
            price: Number(p.price),
            original_price: p.original_price ? Number(p.original_price) : null,
            cash_price: p.cash_price ? Number(p.cash_price) : null, 
            card_price: p.card_price ? Number(p.card_price) : null, 
            stock_count: Number(p.stock_count),
            gallery: p.gallery || [],
            features: p.features || [],
            colors: Array.isArray(p.colors) ? p.colors : [],
            addon_ids: p.addon_ids || [],
            show_on_home: p.show_on_home ?? true,
            is_outlet: p.is_outlet ?? false,
            is_accessory: p.is_accessory ?? false,
            story_content: Array.isArray(p.story_content) ? p.story_content : [],
            faq_content: Array.isArray(p.faq_content) ? p.faq_content : [],
            tech_specs: p.tech_specs || {},
            packs: normalizedPacks,
            reviews: reviewsData || [],
            shipping_info: p.shipping_info || '',
            warranty_info: p.warranty_info || '',
            payment_info: p.payment_info || '',
        });

        setFeaturesText(stringifyFeatures(p.features));
        setSpecsList(loadedSpecs);
        setLoading(false);
        } catch (err) {
          if (err instanceof AdminFetchError) {
            setErrorMsg(formatAdminSaveError(err.body));
          } else {
            console.error(err);
          }
          setLoading(false);
        }
    } else {
        setLoading(false);
    }
    })();
}, [productId, mode, supabase, router]);

const onSubmit = async () => {
    setSaving(true);
    setErrorMsg('');
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return;

    const specsObject = specsList.reduce((acc, item) => {
    if (item.label && item.value) acc[item.label] = item.value;
    return acc;
    }, {} as Record<string, string>);

    const { reviews, ...productData } = form;

    const finalSlug = form.slug.trim() !== '' ? generateSlug(form.slug) : generateSlug(form.name);

    const serializedPacks = serializePacksForSubmit(form.packs || []);

    const payload = {
    ...productData,
    packs: serializedPacks,
    slug: finalSlug,
    stock_count:
        form.colors.length > 0 ? form.colors.reduce((acc, c) => acc + (c.stock || 0), 0) : form.stock_count,
    features: parseFeatures(featuresText),
    tech_specs: specsObject,
    };

    let responseData: any = null;
    try {
    responseData = await adminFetch<any>(
        mode === 'create' ? '/api/admin/products' : `/api/admin/products?id=${productId}`,
        {
        method: mode === 'create' ? 'POST' : 'PATCH',
        body: JSON.stringify(payload),
        }
    );
    } catch (err) {
    setErrorMsg(formatAdminSaveError(err instanceof AdminFetchError ? err.body : err));
    setSaving(false);
    return;
    }

    try {
        let finalId = productId;
        if (mode === 'create') {
        finalId = responseData?.id || responseData?.product?.id;
        }

        if (finalId) {
        await supabase
            .from('products')
            .update({
            packs: serializedPacks,
            video_url: form.video_url && form.video_url.trim() ? form.video_url.trim() : null,
            is_outlet: form.is_outlet,
            is_accessory: form.is_accessory,
            shipping_info: form.shipping_info,
            warranty_info: form.warranty_info,
            payment_info: form.payment_info,
            })
            .eq('id', finalId);

        const { data: existingReviews } = await supabase.from('product_reviews').select('id').eq('product_id', finalId);

        if (existingReviews) {
            const existingIds = existingReviews.map((r) => r.id);
            const currentIds = reviews.map((r) => r.id);
            const idsToDelete = existingIds.filter((id) => !currentIds.includes(id));
            if (idsToDelete.length > 0) {
            await supabase.from('product_reviews').delete().in('id', idsToDelete);
            }
        }

        if (reviews && reviews.length > 0) {
            const reviewsPayload = reviews.map((r) => ({
            id: r.id,
            product_id: finalId,
            customer_name_manual: r.customer_name_manual,
            rating: r.rating,
            review_text: r.review_text,
            is_verified_purchase: r.is_verified_purchase,
            review_images_gallery: r.review_images_gallery || [],
            }));
            await supabase.from('product_reviews').upsert(reviewsPayload);
        }
        }
    } catch (e) {
        console.error('Error guardando extras o reseñas:', e);
    }
    router.push('/admin-dashboard/inventory');
};

if (loading) {
    return (
    <div className="h-96 flex items-center justify-center">
        <Icon name="ArrowPathIcon" size={32} className="animate-spin text-gray-400" />
    </div>
    );
}

const packsCount = (form.packs || []).length;
const displayCardPrice = Number(form.card_price || form.price || 0);
const displayCashPrice =
    form.cash_price != null && Number(form.cash_price) > 0 && Number(form.cash_price) < displayCardPrice
        ? Number(form.cash_price)
        : null;

const checklist = [
    { ok: form.name.trim().length > 0, label: 'Nombre cargado', hint: 'Obligatorio' },
    { ok: Boolean(form.image_url), label: 'Foto principal', hint: 'Recomendada para la tienda' },
    {
        ok: displayCardPrice > 0 && (form.stock_count > 0 || packsCount > 0),
        label: 'Precio y stock > 0',
        hint: 'Necesario para poder comprarlo',
    },
    {
        ok: form.is_active,
        label: 'Estado Publicado activo',
        hint: form.is_active ? 'Visible en la tienda' : 'Actualmente pausado',
    },
];

return (
    <div className="w-full pb-20 space-y-5">
    {/* Top bar sticky */}
    <div className="sticky top-0 bg-white/95 backdrop-blur z-20 px-5 py-3.5 rounded-2xl border border-neutral-200/80 shadow-sm flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
            <Link
                href="/admin-dashboard/inventory"
                className="p-2 rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
                title="Volver al inventario"
            >
                <Icon name="ArrowLeftIcon" size={16} />
            </Link>
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-heading font-bold text-neutral-900 truncate">
                        {form.name.trim() || (mode === 'create' ? 'Nuevo producto' : 'Editar producto')}
                    </h1>
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            form.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                        }`}
                    >
                        <span className={`w-1.5 h-1.5 rounded-full ${form.is_active ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
                        {form.is_active ? 'Publicado' : 'Pausado'}
                    </span>
                </div>
                <p className="text-xs text-neutral-500">
                    {mode === 'create'
                        ? 'Completá la pestaña Esencial y guardá. Lo demás es opcional.'
                        : 'Editá solo lo que necesites y guardá los cambios.'}
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
        <Link
            href="/admin-dashboard/inventory"
            className="px-3.5 py-2 border border-neutral-200 rounded-xl hover:bg-neutral-100 text-xs font-semibold text-neutral-700 transition-colors"
        >
            Cancelar
        </Link>
        <button
            onClick={onSubmit}
            disabled={saving}
            className="px-4 py-2 bg-neutral-900 text-white rounded-xl hover:bg-neutral-800 disabled:opacity-50 text-xs font-semibold shadow-sm transition-colors inline-flex items-center gap-1.5"
            type="button"
        >
            {saving ? 'Guardando...' : 'Guardar producto'}
        </button>
        </div>
    </div>

    {errorMsg && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 text-sm font-medium">
        {errorMsg}
        </div>
    )}

    {/* Layout de 2 columnas: Principal (Tabs) + Lateral Sticky (Publicación y Preview) */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-8 space-y-4">
        {/* Navegación por 3 pestañas claras */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 p-1.5 shadow-sm grid grid-cols-3 gap-1.5">
            <button
                type="button"
                onClick={() => setActiveTab('essential')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'essential'
                        ? 'bg-neutral-900 text-white shadow-sm'
                        : 'text-neutral-600 hover:bg-neutral-100'
                }`}
            >
                <span>1. Esencial</span>
            </button>
            <button
                type="button"
                onClick={() => setActiveTab('packs')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'packs'
                        ? 'bg-neutral-900 text-white shadow-sm'
                        : 'text-neutral-600 hover:bg-neutral-100'
                }`}
            >
                <span>2. Kits / Packs</span>
                <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        activeTab === 'packs' ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}
                >
                    {packsCount}
                </span>
            </button>
            <button
                type="button"
                onClick={() => setActiveTab('extras')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'extras'
                        ? 'bg-neutral-900 text-white shadow-sm'
                        : 'text-neutral-600 hover:bg-neutral-100'
                }`}
            >
                <span>3. Ficha y Extras</span>
            </button>
        </div>

        {/* === TAB 1: ESENCIAL === */}
        <div className={activeTab === 'essential' ? 'space-y-3' : 'hidden'}>
        {/* Selector compacto de tipo de producto (1 fila) */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs font-heading font-bold text-neutral-700">
                Tipo de producto:
            </span>
            <div className="inline-flex rounded-xl bg-neutral-100 p-1 gap-1">
                <button
                    type="button"
                    onClick={() => setForm((s) => ({ ...s, is_accessory: true }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        form.is_accessory
                            ? 'bg-white text-neutral-900 shadow-xs'
                            : 'text-neutral-500 hover:text-neutral-800'
                    }`}
                >
                    🎧 Accesorio simple
                </button>
                <button
                    type="button"
                    onClick={() => setForm((s) => ({ ...s, is_accessory: false }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        !form.is_accessory
                            ? 'bg-white text-neutral-900 shadow-xs'
                            : 'text-neutral-500 hover:text-neutral-800'
                    }`}
                >
                    📷 Cámara / Con Kits
                </button>
            </div>
        </div>

        {/* 1. MULTIMEDIA (colapsada en edición para ver todo en 1 pantalla; abierta al crear) */}
        <FormAccordion title="Multimedia Principal" icon="📸" defaultOpen={mode === 'create'}>
        <p className="text-xs text-gray-500 mb-4 -mt-2">
            La foto de portada es la que se mostrará como tarjeta principal en el Inicio.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUploader
            label="⭐ Portada Principal"
            previewUrl={form.image_url}
            showSafeZone={true}
            onUpload={async (f) => {
                const url = await uploadToSupabase(f);
                setForm((s) => ({ ...s, image_url: url }));
            }}
            onRemove={() => setForm((s) => ({ ...s, image_url: '' }))}
            />
            <div className="bg-gray-50 p-4 rounded-lg border border-dashed">
            <h3 className="text-xs font-bold uppercase text-gray-500 mb-2">Galería General</h3>
            <div className="grid grid-cols-3 gap-2">
                {form.gallery.map((url, idx) => (
                <div
                    key={url + idx}
                    draggable
                    onDragStart={(e) => {
                    e.stopPropagation();
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', idx.toString());
                    }}
                    onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    }}
                    onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const fromIdxStr = e.dataTransfer.getData('text/plain');
                    if (fromIdxStr) {
                        const fromIdx = parseInt(fromIdxStr, 10);
                        if (!isNaN(fromIdx) && fromIdx !== idx) {
                        const newGallery = [...form.gallery];
                        const [moved] = newGallery.splice(fromIdx, 1);
                        newGallery.splice(idx, 0, moved);
                        setForm((s) => ({ ...s, gallery: newGallery }));
                        }
                    }
                    }}
                    className="relative aspect-square rounded-md overflow-hidden border bg-white group cursor-move"
                >
                    <img src={url} alt="Gallery item" className="w-full h-full object-cover pointer-events-none" />
                    <button
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setForm((s) => ({ ...s, gallery: s.gallery.filter((_, i) => i !== idx) }));
                    }}
                    className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                    type="button"
                    >
                    <Icon name="XMarkIcon" size={10} />
                    </button>
                </div>
                ))}
                <div className="aspect-square">
                <ImageUploader
                    label=""
                    onUpload={async (f) => {
                    const url = await uploadToSupabase(f);
                    setForm((s) => ({ ...s, gallery: [...s.gallery, url] }));
                    }}
                />
                </div>
            </div>
            </div>
        </div>

        <div className="mt-4">
          <VideoSourceField
            label="🎬 Video general del producto (opcional)"
            helperText="Se muestra en la galería del producto (útil para productos sin kits o demo general de la cámara)."
            value={form.video_url || ''}
            onChange={(url) => setForm((s) => ({ ...s, video_url: url || null }))}
            onUploadFile={uploadToSupabase}
          />
        </div>
        </FormAccordion>

        {/* 2. INFORMACIÓN GENERAL */}
        <FormAccordion title="Información del Producto" icon="📝" defaultOpen={true}>
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Nombre</label>
                <input
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                className="w-full p-2 border rounded-md text-sm"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1 flex items-center justify-between">
                <span>URL Amigable (Slug)</span>
                <button
                    type="button"
                    onClick={() => setForm((s) => ({ ...s, slug: generateSlug(s.name) }))}
                    className="text-blue-500 hover:underline lowercase text-[9px] font-bold"
                >
                    Autocompletar
                </button>
                </label>
                <input
                value={form.slug}
                onChange={(e) => setForm((s) => ({ ...s, slug: generateSlug(e.target.value) }))}
                className="w-full p-2 border rounded-md text-sm bg-gray-50 focus:bg-white transition-colors"
                placeholder="ej: arnes-para-perro"
                />
            </div>
            </div>

            <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">Modelo</label>
            <input
                value={form.model}
                onChange={(e) => setForm((s) => ({ ...s, model: e.target.value }))}
                className="w-full p-2 border rounded-md text-sm"
            />
            </div>

            <div>
            <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                Descripción Corta / Resumen
            </label>
            <textarea
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                className="w-full p-2 border rounded-md h-20 text-sm"
            />
            </div>

            {packsCount > 0 ? (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/70 border border-blue-200/80 rounded-xl p-3.5">
                  <div className="text-xs text-blue-950 leading-snug">
                    <p className="font-bold">Stock físico real de esta cámara en depósito</p>
                    <p className="text-blue-800/90 mt-0.5">
                      Alimenta automáticamente a tus {packsCount} kits. Los precios de venta al público se editan en la pestaña{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('packs')}
                        className="font-bold underline underline-offset-2 hover:text-blue-950"
                      >
                        2. Kits / Packs
                      </button>
                      .
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <label className="text-[10px] font-bold uppercase text-blue-700 whitespace-nowrap">
                      Stock físico
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.stock_count}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, stock_count: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="w-24 h-10 px-3 border border-blue-300 rounded-lg bg-white text-sm font-mono font-bold text-neutral-900 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                </div>

                <details className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3.5 py-2.5">
                  <summary className="text-xs font-semibold text-neutral-500 cursor-pointer select-none hover:text-neutral-800">
                    Precios base de referencia (opcional — no se cobran cuando tiene Kits)
                  </summary>
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1 whitespace-nowrap">Precio Base ($U)</label>
                      <input
                        type="number"
                        value={form.price}
                        onChange={(e) => setForm((s) => ({ ...s, price: Number(e.target.value) }))}
                        className="w-full h-9 px-2.5 border border-neutral-200 rounded-lg bg-white text-xs font-mono font-bold text-neutral-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1 whitespace-nowrap">Tachado ($U)</label>
                      <input
                        type="number"
                        value={form.original_price || ''}
                        onChange={(e) =>
                          setForm((s) => ({ ...s, original_price: e.target.value ? Number(e.target.value) : null }))
                        }
                        className="w-full h-9 px-2.5 border border-neutral-200 rounded-lg bg-white text-xs font-mono text-neutral-600"
                        placeholder="Opcional"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-emerald-700 mb-1 whitespace-nowrap">Transf. ($U)</label>
                      <input
                        type="number"
                        value={form.cash_price || ''}
                        onChange={(e) =>
                          setForm((s) => ({ ...s, cash_price: e.target.value ? Number(e.target.value) : null }))
                        }
                        className="w-full h-9 px-2.5 border border-emerald-200 rounded-lg bg-emerald-50/50 text-xs font-mono font-bold text-emerald-800"
                        placeholder="Opcional"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1 whitespace-nowrap">Tarjeta ($U)</label>
                      <input
                        type="number"
                        value={form.card_price || ''}
                        onChange={(e) =>
                          setForm((s) => ({ ...s, card_price: e.target.value ? Number(e.target.value) : null }))
                        }
                        className="w-full h-9 px-2.5 border border-neutral-200 rounded-lg bg-white text-xs font-mono font-bold text-neutral-800"
                        placeholder="Opcional"
                      />
                    </div>
                  </div>
                </details>
              </div>
            ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end bg-neutral-50 p-4 rounded-xl border border-neutral-200/70">
            <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1.5 whitespace-nowrap">Precio Base ($U)</label>
                <input
                type="number"
                value={form.price}
                onChange={(e) => setForm((s) => ({ ...s, price: Number(e.target.value) }))}
                className="w-full h-10 px-3 border border-blue-200 rounded-lg font-bold text-blue-700 bg-white text-sm font-mono focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1.5 whitespace-nowrap">Tachado ($U)</label>
                <input
                type="number"
                value={form.original_price || ''}
                onChange={(e) =>
                    setForm((s) => ({ ...s, original_price: e.target.value ? Number(e.target.value) : null }))
                }
                className="w-full h-10 px-3 border border-neutral-200 rounded-lg bg-white text-sm font-mono text-neutral-600 focus:ring-2 focus:ring-neutral-900/10 outline-none"
                placeholder="Opcional"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold uppercase text-emerald-700 mb-1.5 whitespace-nowrap">Transf. ($U)</label>
                <input
                type="number"
                value={form.cash_price || ''}
                onChange={(e) =>
                    setForm((s) => ({ ...s, cash_price: e.target.value ? Number(e.target.value) : null }))
                }
                className="w-full h-10 px-3 border border-emerald-300 rounded-lg font-bold text-emerald-800 bg-emerald-50/70 text-sm font-mono focus:ring-2 focus:ring-emerald-500/20 outline-none"
                placeholder="Opcional"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-600 mb-1.5 whitespace-nowrap">Tarjeta ($U)</label>
                <input
                type="number"
                value={form.card_price || ''}
                onChange={(e) =>
                    setForm((s) => ({ ...s, card_price: e.target.value ? Number(e.target.value) : null }))
                }
                className="w-full h-10 px-3 border border-neutral-300 rounded-lg font-bold text-neutral-900 bg-white text-sm font-mono focus:ring-2 focus:ring-neutral-900/10 outline-none"
                placeholder="Opcional"
                />
            </div>
            <div>
                <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1.5 whitespace-nowrap">
                Stock Total
                </label>
                <input
                type="number"
                min={0}
                value={form.stock_count}
                onChange={(e) => setForm((s) => ({ ...s, stock_count: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full h-10 px-3 border border-neutral-200 rounded-lg bg-white text-sm font-mono font-bold text-neutral-900 focus:ring-2 focus:ring-neutral-900/10 outline-none"
                />
            </div>
            </div>
            )}
        </div>
        </FormAccordion>
        </div>

        {/* === TAB 2: PACKS / KITS === */}
        <div className={activeTab === 'packs' ? 'space-y-4' : 'hidden'}>
        <div className="bg-white rounded-2xl border border-neutral-200/80 p-4 shadow-sm flex items-start gap-3">
            <Icon name="InformationCircleIcon" size={18} className="text-neutral-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-neutral-600 leading-relaxed">
                Los <strong>Kits / Packs</strong> son las opciones que el cliente elige dentro de la página de una cámara (por ejemplo: <em>Solo Cámara</em>, <em>Kit Starter</em>, <em>Kit Creator</em>). Para un accesorio simple podés dejar esta pestaña vacía.
            </p>
        </div>
        {/* 3. PACKS CONFIGURABLES CON SUS PROPIOS PRECIOS */}
        <FormAccordion title="Packs y Kits Especiales" icon="📦" defaultOpen={true}>
        <div className="space-y-3">
            {(form.packs || []).map((pack, idx) => {
            const packKey = pack.id || `pack-${idx}`;
            const isExpanded = expandedPackId === packKey;
            const packCardPrice = Number(pack.card_price || pack.price || 0);
            const packCashPrice =
              pack.cash_price != null && Number(pack.cash_price) > 0 ? Number(pack.cash_price) : null;
            const packThumb = pack.images?.[0] || form.image_url || '';
            const lookupForSummary = buildProductsLookup([
              ...allProducts,
              ...(productId
                ? [{ id: productId, name: form.name || 'Este producto', stock_count: form.stock_count, is_active: form.is_active }]
                : []),
            ]);
            const summaryStock = computePackEffectiveStock(pack, lookupForSummary).stock;

            return (
            <div
                key={packKey}
                className={`bg-white border rounded-xl relative shadow-xs transition-colors ${
                  isExpanded ? 'border-neutral-900/30 p-4 sm:p-5 space-y-4' : 'border-neutral-200 hover:border-neutral-300 px-3.5 py-2.5'
                }`}
            >
                <div className={`flex flex-wrap items-center justify-between gap-2 ${isExpanded ? 'pb-3 border-b border-neutral-100' : ''}`}>
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-neutral-900 text-white text-[11px] font-black flex-shrink-0">
                      #{idx + 1}
                    </span>

                    <div className="w-9 h-9 rounded-lg border border-neutral-200 bg-neutral-50 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {packThumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={packThumb} alt={pack.name || 'Kit'} className="w-full h-full object-contain p-0.5" />
                      ) : (
                        <Icon name="PhotoIcon" size={14} className="text-neutral-300" />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedPackId(isExpanded ? null : packKey)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-neutral-900 truncate">
                          {pack.name?.trim() || 'Kit sin nombre'}
                        </span>
                        {pack.badge?.text?.trim() && (() => {
                          const pBadge = resolveBadgePresentation(pack.badge.variant, pack.badge.text);
                          return (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${pBadge.className}`}
                              style={pBadge.style}
                            >
                              {pack.badge.text}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-neutral-500 mt-0.5">
                        <span className="font-mono font-bold text-neutral-800">
                          $U {packCardPrice.toLocaleString('es-UY')}
                        </span>
                        {packCashPrice && (
                          <span className="font-mono text-emerald-700 font-semibold">
                            Transf. $U {packCashPrice.toLocaleString('es-UY')}
                          </span>
                        )}
                        <span className={summaryStock > 0 ? 'text-neutral-500' : 'text-red-600 font-semibold'}>
                          · {summaryStock} {summaryStock === 1 ? 'kit' : 'kits'}
                        </span>
                      </div>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => movePack(idx, -1)}
                        disabled={idx === 0}
                        title="Subir posición"
                        className="px-2 py-1 text-[11px] font-bold text-neutral-700 hover:bg-neutral-200/70 disabled:opacity-30 transition-colors"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => movePack(idx, 1)}
                        disabled={idx === (form.packs?.length || 0) - 1}
                        title="Bajar posición"
                        className="px-2 py-1 text-[11px] font-bold text-neutral-700 hover:bg-neutral-200/70 disabled:opacity-30 border-l border-neutral-200 transition-colors"
                      >
                        ↓
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedPackId(isExpanded ? null : packKey)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        isExpanded
                          ? 'bg-neutral-900 text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      {isExpanded ? 'Cerrar' : 'Editar'}
                    </button>

                    <button
                      onClick={() => removePack(idx)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      type="button"
                      title="Eliminar pack"
                    >
                      <Icon name="TrashIcon" size={16} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                <div className="space-y-4">
                {/* 3 mini-tabs internas para mantener el kit limpio y en 1 pantalla */}
                <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-neutral-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPackSubTab('general')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      packSubTab === 'general'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Datos y Precios
                  </button>
                  <button
                    type="button"
                    onClick={() => setPackSubTab('media')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                      packSubTab === 'media'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <span>Fotos y Video</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-neutral-200/80 text-[10px] font-bold text-neutral-700">
                      {(pack.images || []).length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPackSubTab('components')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                      packSubTab === 'components'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    <span>Stock y Componentes</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-neutral-200/80 text-[10px] font-bold text-neutral-700">
                      {(pack.components || []).length}
                    </span>
                  </button>
                </div>

                {/* === SUB-TAB 1: DATOS, PRECIOS, BADGE Y QUÉ INCLUYE === */}
                {packSubTab === 'general' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">Nombre del Kit</label>
                      <input
                        value={pack.name}
                        onChange={(e) => updatePack(idx, 'name', e.target.value)}
                        className="w-full h-9 px-3 border border-neutral-200 rounded-lg bg-white text-sm font-bold text-neutral-900 focus:ring-2 focus:ring-neutral-900/10 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">Resumen corto (Tagline)</label>
                      <input
                        value={pack.tagline || ''}
                        onChange={(e) => updatePack(idx, 'tagline', e.target.value)}
                        className="w-full h-9 px-3 border border-neutral-200 rounded-lg bg-white text-sm text-neutral-700 focus:ring-2 focus:ring-neutral-900/10 outline-none"
                        placeholder="Ej: Cámara + Memoria 64GB"
                      />
                    </div>
                  </div>

                  {/* 4 Precios clavados en una horizontal */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end bg-neutral-50 border border-neutral-200/80 rounded-xl p-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-600 mb-1 whitespace-nowrap">Tarjeta / MP ($U)</label>
                      <input
                        type="number"
                        value={pack.card_price || ''}
                        onChange={(e) => updatePack(idx, 'card_price', e.target.value ? Number(e.target.value) : null)}
                        className="w-full h-9 px-2.5 border border-neutral-300 rounded-lg bg-white text-sm font-mono font-bold text-neutral-900"
                        placeholder="Opcional"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-emerald-700 mb-1 whitespace-nowrap">Transf. ($U)</label>
                      <input
                        type="number"
                        value={pack.cash_price || ''}
                        onChange={(e) => updatePack(idx, 'cash_price', e.target.value ? Number(e.target.value) : null)}
                        className="w-full h-9 px-2.5 border border-emerald-300 rounded-lg bg-emerald-50/70 text-sm font-mono font-bold text-emerald-800"
                        placeholder="Opcional"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1 whitespace-nowrap">Tachado ($U)</label>
                      <input
                        type="number"
                        value={pack.original_price || ''}
                        onChange={(e) =>
                          updatePack(idx, 'original_price', e.target.value ? Number(e.target.value) : null)
                        }
                        className="w-full h-9 px-2.5 border border-neutral-200 rounded-lg bg-white text-sm font-mono text-neutral-500"
                        placeholder="Opcional"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1 whitespace-nowrap">Ref / Base ($U)</label>
                      <input
                        type="number"
                        value={pack.price}
                        onChange={(e) => updatePack(idx, 'price', Number(e.target.value))}
                        className="w-full h-9 px-2.5 border border-blue-200 rounded-lg bg-white text-sm font-mono font-bold text-blue-700"
                      />
                    </div>
                  </div>

                  {/* Badge + Paleta compacta en 1 bloque */}
                  <div className="bg-neutral-50 border border-neutral-200/80 rounded-xl p-3 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">Texto del Badge (opcional)</label>
                        <input
                          value={pack.badge?.text || ''}
                          onChange={(e) =>
                            updatePack(idx, 'badge', {
                              text: e.target.value,
                              variant: pack.badge?.variant || 'red',
                            })
                          }
                          className="w-full h-9 px-3 border border-neutral-200 rounded-lg bg-white text-xs font-bold text-neutral-900"
                          placeholder="Ej: REGALO GRATIS, MÁS VENDIDO"
                        />
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-2 h-9">
                        <span className="text-[10px] font-semibold uppercase text-neutral-400">Vista previa:</span>
                        {pack.badge?.text?.trim() ? (() => {
                          const preview = resolveBadgePresentation(pack.badge.variant, pack.badge.text);
                          return (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${preview.className}`}
                              style={preview.style}
                            >
                              {pack.badge.text}
                            </span>
                          );
                        })() : (
                          <span className="text-[11px] text-neutral-400 italic">Sin badge</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {BADGE_COLOR_PRESETS.map((preset) => {
                        const isActive = (pack.badge?.variant || 'red') === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              updatePack(idx, 'badge', {
                                text: pack.badge?.text || '',
                                variant: preset.id,
                              })
                            }
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-all ${
                              isActive
                                ? 'border-neutral-900 bg-white text-neutral-900 shadow-xs ring-1 ring-neutral-900/15'
                                : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/15 flex-shrink-0"
                              style={{ backgroundColor: preset.swatch }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                      <label
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all ${
                          String(pack.badge?.variant || '').startsWith('#')
                            ? 'border-neutral-900 bg-white text-neutral-900 shadow-xs ring-1 ring-neutral-900/15'
                            : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                        }`}
                        title="Elegir cualquier color personalizado"
                      >
                        <input
                          type="color"
                          value={
                            /^#[0-9a-f]{6}$/i.test(String(pack.badge?.variant || ''))
                              ? String(pack.badge?.variant)
                              : '#111827'
                          }
                          onChange={(e) =>
                            updatePack(idx, 'badge', {
                              text: pack.badge?.text || '',
                              variant: e.target.value,
                            })
                          }
                          className="w-3.5 h-3.5 rounded border-0 p-0 bg-transparent cursor-pointer"
                        />
                        <span>Libre</span>
                      </label>
                    </div>
                  </div>

                  {/* Visibilidad + Qué incluye */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl hover:bg-neutral-100/70 transition-colors">
                      <input
                        type="checkbox"
                        checked={pack.show_on_home || false}
                        onChange={(e) => updatePack(idx, 'show_on_home', e.target.checked)}
                        className="w-4 h-4 rounded text-neutral-900 border-neutral-300"
                      />
                      <span className="text-xs font-semibold text-neutral-800">Mostrar Kit en Home</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer bg-neutral-50 border border-neutral-200 px-3 py-2 rounded-xl hover:bg-neutral-100/70 transition-colors">
                      <input
                        type="checkbox"
                        checked={pack.featured_in_menu || false}
                        onChange={(e) => updatePack(idx, 'featured_in_menu', e.target.checked)}
                        className="w-4 h-4 rounded text-amber-500 border-neutral-300 focus:ring-amber-500"
                      />
                      <span className="text-xs font-semibold text-neutral-800">⭐ Destacar en Menú Superior</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-neutral-500 mb-1">
                      ¿Qué incluye? (Uno por línea)
                    </label>
                    <textarea
                      value={pack.includes?.join('\n') || ''}
                      onChange={(e) => updatePack(idx, 'includes', e.target.value.split('\n'))}
                      className="w-full p-2.5 border border-neutral-200 rounded-xl bg-white text-xs sm:text-sm h-24 focus:ring-2 focus:ring-neutral-900/10 outline-none"
                    />
                  </div>
                </div>
                )}

                {/* === SUB-TAB 2: FOTOS Y VIDEO === */}
                {packSubTab === 'media' && (
                <div className="space-y-3.5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[10px] font-bold uppercase text-neutral-500">
                        Fotos de este Kit (Arrastrá la principal al inicio)
                      </label>
                      <span className="text-[10px] font-medium text-neutral-400">
                        📐 1:1 · 1200×1200 px · Optimización automática
                      </span>
                    </div>
                    <PackGalleryEditor
                      images={pack.images || []}
                      onChange={(newImgs) => updatePack(idx, 'images', newImgs)}
                      onUpload={uploadToSupabase}
                      videoUrl={pack.video_url}
                      videoPosition={
                        pack.video_position != null
                          ? pack.video_position
                          : pack.video_first
                            ? 0
                            : null
                      }
                      onVideoPositionChange={(pos) => {
                        setForm((s) => {
                          const nextPacks = [...s.packs];
                          nextPacks[idx] = {
                            ...nextPacks[idx],
                            video_position: pos,
                            video_first: pos === 0,
                          };
                          return { ...s, packs: nextPacks };
                        });
                      }}
                      onRemoveVideo={() => {
                        setForm((s) => {
                          const nextPacks = [...s.packs];
                          nextPacks[idx] = {
                            ...nextPacks[idx],
                            video_url: null,
                            video_first: false,
                            video_position: null,
                          };
                          return { ...s, packs: nextPacks };
                        });
                      }}
                    />
                  </div>

                  <VideoSourceField
                    label={`🎬 Video de ${pack.name || `Kit #${idx + 1}`} (opcional)`}
                    helperText="Al cargar un video, aparece arriba en la galería para que lo arrastres a la posición que quieras (#1, #2, #3...)."
                    value={pack.video_url || ''}
                    onChange={(url) => updatePack(idx, 'video_url', url || null)}
                    onUploadFile={uploadToSupabase}
                  />
                </div>
                )}

                {/* === SUB-TAB 3: STOCK Y COMPONENTES === */}
                {packSubTab === 'components' && (
                <div className="space-y-3">
                  {(() => {
                    const lookup = buildProductsLookup([
                      ...allProducts,
                      ...(productId
                        ? [{ id: productId, name: form.name || 'Este producto', stock_count: form.stock_count, is_active: true }]
                        : []),
                    ]);
                    const r = computePackEffectiveStock(pack, lookup);
                    const bg = r.stock === 0 ? 'bg-red-50 border-red-200 text-red-800' : 'bg-emerald-50 border-emerald-200 text-emerald-900';
                    return (
                      <div className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border rounded-xl text-xs ${bg}`}>
                        <span className="font-bold">Stock calculado disponible: <span className="font-mono text-sm">{r.stock} kits</span></span>
                        {r.limiting && r.ok ? (
                          <span className="text-[11px] opacity-85">
                            Limita: {r.limiting.product_name || r.limiting.product_id} ({r.limiting.available}/{r.limiting.per_kit})
                          </span>
                        ) : !r.ok ? (
                          <span className="text-[11px] opacity-85">
                            {r.breakdown.length === 0 ? 'Sin componentes cargados' : 'Componente faltante o inactivo'}
                          </span>
                        ) : null}
                      </div>
                    );
                  })()}

                  <div className="space-y-2 border border-neutral-200 rounded-xl bg-neutral-50/70 p-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase text-neutral-600">Componentes que descuenta este Kit</label>
                      <button
                        type="button"
                        onClick={() => addPackComponent(idx)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 transition-colors"
                      >
                        + Agregar componente
                      </button>
                    </div>

                    {(pack.components || []).length === 0 ? (
                      <div className="text-xs text-neutral-500 bg-white border border-dashed border-neutral-200 rounded-lg p-3 text-center">
                        Este kit aún no tiene componentes cargados.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(pack.components || []).map((component, cIdx) => (
                          <div key={component.id || cIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 bg-white border border-neutral-200/80 rounded-lg p-2.5">
                            <div className="md:col-span-6">
                              <label className="text-[10px] font-bold uppercase text-neutral-500 mb-1 block">Producto componente</label>
                              <select
                                value={component.product_id || ''}
                                onChange={(e) => updatePackComponent(idx, cIdx, 'product_id', e.target.value)}
                                className="w-full h-9 px-2 border border-neutral-200 rounded-lg text-xs"
                              >
                                <option value="">Seleccionar producto</option>
                                {allProducts.map((ap) => (
                                  <option key={ap.id} value={ap.id}>{ap.name}</option>
                                ))}
                              </select>
                            </div>

                            <div className="md:col-span-2">
                              <label className="text-[10px] font-bold uppercase text-neutral-500 mb-1 block">Cantidad</label>
                              <input
                                type="number"
                                min={1}
                                value={component.quantity ?? 1}
                                onChange={(e) => updatePackComponent(idx, cIdx, 'quantity', Number(e.target.value || 1))}
                                className="w-full h-9 px-2 border border-neutral-200 rounded-lg text-xs font-mono"
                              />
                            </div>

                            <div className="md:col-span-3">
                              <label className="text-[10px] font-bold uppercase text-neutral-500 mb-1 block">Rol</label>
                              <select
                                value={component.role}
                                onChange={(e) => updatePackComponent(idx, cIdx, 'role', e.target.value)}
                                className="w-full h-9 px-2 border border-neutral-200 rounded-lg text-xs"
                              >
                                <option value="primary">Primary</option>
                                <option value="component">Component</option>
                              </select>
                            </div>

                            <div className="md:col-span-1 flex items-end">
                              <button
                                type="button"
                                onClick={() => removePackComponent(idx, cIdx)}
                                className="w-full h-9 text-xs font-bold rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                                title="Eliminar componente"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                )}
                </div>
                )}
            </div>
            );
            })}
        </div>

        <button
            onClick={addPack}
            className="mt-4 px-4 py-3 bg-purple-50 border-2 border-dashed border-purple-300 text-purple-700 rounded-xl text-xs font-bold hover:bg-purple-100 transition-colors w-full flex items-center justify-center gap-2"
            type="button"
        >
            <Icon name="PlusIcon" size={16} /> Agregar Nuevo Pack
        </button>
        </FormAccordion>
        </div>

        {/* === TAB 3: FICHA Y EXTRAS (OPCIONAL) === */}
        <div className={activeTab === 'extras' ? 'space-y-4' : 'hidden'}>
        <div className="bg-white rounded-2xl border border-neutral-200/80 p-4 shadow-sm flex items-start gap-3">
            <Icon name="SparklesIcon" size={18} className="text-neutral-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-neutral-600 leading-relaxed">
                Todo lo de esta pestaña es <strong>100% opcional</strong>: sirve para enriquecer la ficha del producto con colores, tabla de especificaciones, historia visual, reseñas y preguntas frecuentes.
            </p>
        </div>
        {/* 4. VARIANTES DE COLOR */}
        <FormAccordion title="Variantes de Color" icon="🎨">
        <div className="flex flex-wrap sm:flex-nowrap items-end gap-3 mb-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex-1 w-full sm:w-auto">
            <label className="text-[10px] font-bold uppercase text-gray-500">Color</label>
            <input
                value={newColorName}
                onChange={(e) => setNewColorName(e.target.value)}
                className="w-full p-2 border rounded-md text-sm"
                placeholder="Ej: Blanco"
            />
            </div>
            <div>
            <label className="text-[10px] font-bold uppercase text-gray-500">Hex</label>
            <input
                type="color"
                value={newColorHex}
                onChange={(e) => setNewColorHex(e.target.value)}
                className="w-12 h-9 p-0 border rounded cursor-pointer"
            />
            </div>
            <button
            onClick={addVariant}
            className="px-5 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 font-bold h-9 w-full sm:w-auto"
            type="button"
            >
            Agregar
            </button>
        </div>

        <div className="space-y-3">
            {form.colors.map((color, idx) => (
            <div key={color.id || idx} className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm">
                <div className="flex items-center justify-between p-3 bg-gray-50/50">
                <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full border border-gray-300 shadow-sm" style={{ backgroundColor: color.hex }} />
                    <span className="font-bold text-gray-800 text-sm">{color.name}</span>
                    <span className="text-[10px] font-bold bg-white border px-2 py-0.5 rounded-full text-gray-500 shadow-sm">
                    Stock: {color.stock}
                    </span>
                </div>
                <div className="flex items-center gap-4">
                    <button
                    onClick={() => setEditingVariantIndex(editingVariantIndex === idx ? null : idx)}
                    className="text-blue-600 text-xs font-bold hover:underline"
                    type="button"
                    >
                    Editar
                    </button>
                    <button onClick={() => removeVariant(idx)} className="text-gray-400 hover:text-red-600 transition-colors" type="button">
                    <Icon name="TrashIcon" size={16} />
                    </button>
                </div>
                </div>

                {editingVariantIndex === idx && (
                <div className="p-4 border-t border-gray-100 flex flex-col gap-4 bg-white">
                    <div className="flex items-center gap-3">
                    <label className="text-[10px] font-bold uppercase text-gray-500">Stock Disponible:</label>
                    <input
                        type="number"
                        min={0}
                        value={color.stock}
                        onChange={(e) => updateVariantStock(Math.max(0, Number(e.target.value) || 0), idx)}
                        className="w-24 p-1.5 border border-gray-300 rounded-md text-sm font-mono"
                    />
                    </div>
                    <div className="flex gap-2 flex-wrap">
                    {color.images.map((img, i) => (
                        <img key={i} src={img} className="w-16 h-16 object-cover rounded-lg border border-gray-200 shadow-sm" alt="" />
                    ))}
                    <label className="w-16 h-16 flex items-center justify-center border-2 border-dashed border-blue-200 bg-blue-50 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors text-blue-500">
                        <Icon name="PlusIcon" size={20} />
                        <input type="file" multiple className="hidden" onChange={(e) => handleVariantImageUpload(e, idx)} />
                    </label>
                    </div>
                </div>
                )}
            </div>
            ))}
        </div>
        </FormAccordion>

        {/* 5. ESPECIFICACIONES TÉCNICAS */}
        <FormAccordion title="Especificaciones del Comparador" icon={<Icon name="ScaleIcon" size={18} />}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200 mb-4">
            {STANDARD_SPECS.map((suggestion) => {
            const exists = specsList.find((s) => s.label === suggestion);
            return (
                <button
                key={suggestion}
                type="button"
                onClick={() => {
                    if (!exists) setSpecsList([...specsList, { label: suggestion, value: '' }]);
                }}
                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all border shadow-sm ${
                    exists
                    ? 'bg-gray-800 border-gray-800 text-white'
                    : 'bg-white border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-200'
                }`}
                >
                {exists ? '✓ ' : '+ '} {suggestion}
                </button>
            );
            })}
        </div>

        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
            {orderedSpecs.map((spec) => {
            const realIdx = specsList.findIndex((s) => s === spec);
            return (
                <div key={realIdx} className="flex gap-3 items-center p-3 rounded-lg border bg-white border-gray-100 shadow-sm">
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                    value={spec.label}
                    onChange={(e) => updateSpec(realIdx, 'label', e.target.value)}
                    className="w-full p-2 border border-transparent hover:border-gray-200 focus:border-blue-500 rounded-md text-xs font-bold outline-none bg-gray-50 transition-colors"
                    placeholder="Ej: Peso"
                    />
                    <input
                    value={spec.value}
                    onChange={(e) => updateSpec(realIdx, 'value', e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-md text-xs outline-none focus:border-blue-500 transition-colors"
                    placeholder="Ej: 150g"
                    />
                </div>
                <button onClick={() => removeSpec(realIdx)} className="p-2 text-gray-300 hover:text-red-600 transition-colors" type="button">
                    <Icon name="TrashIcon" size={18} />
                </button>
                </div>
            );
            })}
        </div>
        </FormAccordion>

        {/* 6. HISTORIA VISUAL */}
        <FormAccordion title="Historia Visual (Storytelling)" icon="📖">
        <p className="text-xs text-gray-500 mb-4 -mt-2 italic">
            Se recomienda subir las fotos/videos desde la Galería Multimedia y luego pegar la URL aquí para armar los bloques.
        </p>
        {form.story_content.map((block, idx) => (
            <div key={idx} className="p-4 border border-gray-200 rounded-xl bg-gray-50 mb-4 relative shadow-sm">
            <button
                onClick={() =>
                setForm((s) => ({ ...s, story_content: s.story_content.filter((_, i) => i !== idx) }))
                }
                className="absolute top-3 right-3 text-gray-400 hover:text-red-600 transition-colors"
                type="button"
            >
                <Icon name="XMarkIcon" size={16} />
            </button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">Tipo de Bloque</label>
                <select
                    value={block.type}
                    onChange={(e) => {
                    const newStory = [...form.story_content];
                    newStory[idx] = { ...newStory[idx], type: e.target.value as any };
                    setForm((s) => ({ ...s, story_content: newStory }));
                    }}
                    className="p-2 border rounded-md bg-white text-xs w-full outline-none"
                >
                    <option value="full_video">Video Full</option>
                    <option value="image_left">Imagen a la Izquierda</option>
                    <option value="image_right">Imagen a la Derecha</option>
                    <option value="banner">Banner Imagen</option>
                </select>
                </div>
                <div>
                <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">URL del Recurso</label>
                <input
                    value={(block as any).image_url || (block as any).video_url}
                    onChange={(e) => {
                    const newStory = [...form.story_content];
                    if (block.type === 'full_video') (newStory[idx] as any).video_url = e.target.value;
                    else (newStory[idx] as any).image_url = e.target.value;
                    setForm((s) => ({ ...s, story_content: newStory }));
                    }}
                    className="p-2 border rounded-md bg-white text-xs w-full outline-none"
                    placeholder="https://..."
                />
                </div>
            </div>
            </div>
        ))}
        <button
            onClick={() =>
            setForm((s) => ({
                ...s,
                story_content: [...s.story_content, { type: 'full_video', video_url: '', title: '', description: '' }],
            }))
            }
            className="w-full py-3 border-2 border-dashed border-blue-200 text-blue-600 text-xs font-bold rounded-xl hover:bg-blue-50 transition-colors"
            type="button"
        >
            + Agregar Bloque de Historia
        </button>
        </FormAccordion>

        {/* 7. RESEÑAS */}
        <FormAccordion title="Reseñas del Producto (Social Proof)" icon="⭐">
        <div className="space-y-4">
            {(form.reviews || []).map((rev, idx) => (
            <div key={rev.id} className="p-5 bg-white rounded-xl relative border border-gray-200 shadow-sm">
                <button
                onClick={() => removeReview(idx)}
                className="absolute top-3 right-3 text-gray-300 hover:text-red-600 transition-colors"
                type="button"
                >
                <Icon name="TrashIcon" size={18} />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 pr-6">
                <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-gray-500 mb-1 block">Nombre del Cliente</label>
                    <input
                    value={rev.customer_name_manual}
                    onChange={(e) => updateReview(idx, 'customer_name_manual', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg bg-gray-50 text-sm font-bold text-gray-800 focus:bg-white transition-colors outline-none"
                    placeholder="Ej: Juan Pérez"
                    />
                </div>
                <div>
                    <label className="text-[10px] font-bold uppercase text-yellow-600 mb-1 block">Estrellas (1 al 5)</label>
                    <input
                    type="number"
                    min="1"
                    max="5"
                    value={rev.rating}
                    onChange={(e) => updateReview(idx, 'rating', Number(e.target.value))}
                    className="w-full p-2 border border-yellow-300 rounded-lg bg-yellow-50 text-sm font-black text-yellow-900 outline-none focus:ring-2 ring-yellow-400"
                    />
                </div>
                </div>

                <div className="mb-4">
                <label className="text-[10px] font-bold uppercase text-gray-500 mb-1 block">Comentario</label>
                <textarea
                    value={rev.review_text}
                    onChange={(e) => updateReview(idx, 'review_text', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-sm h-20 resize-y focus:bg-white transition-colors outline-none"
                    placeholder="Excelente producto, muy recomendado..."
                />
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-gray-100 pt-4">
                <label className="flex items-center gap-2 cursor-pointer bg-green-50 px-3 py-2 rounded-lg border border-green-100 hover:bg-green-100 transition-colors">
                    <input
                    type="checkbox"
                    checked={rev.is_verified_purchase}
                    onChange={(e) => updateReview(idx, 'is_verified_purchase', e.target.checked)}
                    className="w-4 h-4 rounded text-green-600 border-green-300 focus:ring-green-500"
                    />
                    <span className="text-xs font-bold text-green-800">✅ Compra Verificada</span>
                </label>

                <div className="flex items-center gap-2 flex-wrap bg-gray-50 p-2 rounded-lg border border-gray-100">
                    {rev.review_images_gallery?.map((img, i) => (
                    <div key={i} className="relative w-10 h-10 rounded border border-gray-300 overflow-hidden shadow-sm">
                        <img src={img} className="w-full h-full object-cover" alt="Review" />
                        <button
                        onClick={() =>
                            updateReview(
                            idx,
                            'review_images_gallery',
                            rev.review_images_gallery.filter((_, idxImg) => idxImg !== i)
                            )
                        }
                        className="absolute top-0 right-0 bg-red-600 text-white rounded-bl p-0.5"
                        type="button"
                        >
                        <Icon name="XMarkIcon" size={10} />
                        </button>
                    </div>
                    ))}
                    <label className="text-[10px] font-bold text-blue-600 flex items-center gap-1 cursor-pointer hover:bg-blue-100 transition-colors bg-white px-3 py-2 rounded border border-blue-200 shadow-sm h-10">
                    <Icon name="PhotoIcon" size={16} /> Sumar Foto
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                        if (!e.target.files?.length) return;
                        const urls: string[] = [];
                        for (const file of Array.from(e.target.files)) urls.push(await uploadToSupabase(file));
                        updateReview(idx, 'review_images_gallery', [...(rev.review_images_gallery || []), ...urls]);
                        }}
                    />
                    </label>
                </div>
                </div>
            </div>
            ))}
        </div>
        <button
            onClick={addReview}
            className="w-full py-3 mt-2 border-2 border-dashed border-yellow-400 text-yellow-700 bg-yellow-50/50 text-xs font-bold rounded-xl hover:bg-yellow-100 transition-colors flex items-center justify-center gap-2"
            type="button"
        >
            <Icon name="PlusIcon" size={16} /> Agregar Nueva Reseña
        </button>
        </FormAccordion>

        {/* 8. PREGUNTAS FRECUENTES */}
        <FormAccordion title="Preguntas Frecuentes" icon="❓">
        <div className="space-y-4">
            {form.faq_content.map((faq, idx) => (
            <div key={idx} className="p-5 bg-white border border-gray-200 rounded-xl relative shadow-sm">
                <button
                onClick={() => removeFAQ(idx)}
                className="absolute top-3 right-3 text-gray-300 hover:text-red-600 transition-colors"
                type="button"
                >
                <Icon name="XMarkIcon" size={18} />
                </button>
                <div className="space-y-3 pr-6">
                <div>
                    <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">Pregunta</label>
                    <input
                    value={faq.question}
                    onChange={(e) => updateFAQ(idx, 'question', e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-sm font-semibold focus:bg-white outline-none transition-colors"
                    placeholder="Ej: ¿Tiene garantía?"
                    />
                </div>
                <div>
                    <label className="text-[10px] font-bold uppercase text-gray-500 block mb-1">Respuesta</label>
                    <textarea
                    value={faq.answer}
                    onChange={(e) => updateFAQ(idx, 'answer', e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded-md bg-gray-50 text-sm h-20 resize-y focus:bg-white outline-none transition-colors"
                    placeholder="Sí, tiene 1 año..."
                    />
                </div>
                </div>
            </div>
            ))}
        </div>
        <button
            onClick={addFAQ}
            className="w-full py-3 mt-2 border-2 border-dashed border-blue-200 text-blue-600 text-xs font-bold rounded-xl hover:bg-blue-50 transition-colors flex items-center justify-center gap-2"
            type="button"
        >
            <Icon name="PlusIcon" size={16} /> Agregar Pregunta
        </button>
        </FormAccordion>

        {/* 9. POLÍTICAS Y CONDICIONES */}
        <FormAccordion title="Políticas y Condiciones (Desplegables)" icon="📜">
        <div className="space-y-6 max-w-4xl">
            <FormattedTextarea
            label="Garantía y Devoluciones"
            emoji="↩️"
            value={form.warranty_info}
            onChange={(val) => setForm((s) => ({ ...s, warranty_info: val }))}
            placeholder="Ej: Tenés 30 días para devoluciones..."
            />
            <FormattedTextarea
            label="Política de Envíos"
            emoji="🚚"
            value={form.shipping_info}
            onChange={(val) => setForm((s) => ({ ...s, shipping_info: val }))}
            placeholder="Ej: Envío gratis en compras mayores a $2000. Despachos en 24hs..."
            />
            <FormattedTextarea
            label="Medios de Pago"
            emoji="💳"
            value={form.payment_info}
            onChange={(val) => setForm((s) => ({ ...s, payment_info: val }))}
            placeholder="Ej: 12 cuotas sin recargo con MercadoPago. Compra 100% protegida."
            />
        </div>
        </FormAccordion>
        </div>
      </div>

      {/* === COLUMNA LATERAL STICKY COMPACTA: PUBLICACIÓN, CHECKLIST Y PREVIEW === */}
      <aside className="xl:col-span-4 space-y-3 xl:sticky xl:top-20">
        {/* 1. Visibilidad compacta */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 space-y-2.5">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-neutral-500">
                Publicación y visibilidad
            </h2>

            <div className="grid grid-cols-2 xl:grid-cols-1 gap-2">
                <label className="flex items-start gap-2.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer transition-colors">
                    <input
                        type="checkbox"
                        checked={form.is_active}
                        onChange={(e) => setForm((s) => ({ ...s, is_active: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 flex-shrink-0"
                    />
                    <div className="text-xs leading-tight">
                        <span className="font-bold text-neutral-900 block">🟢 Publicado</span>
                        <span className="text-[11px] text-neutral-500">Visible y comprable.</span>
                    </div>
                </label>

                <label className="flex items-start gap-2.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer transition-colors">
                    <input
                        type="checkbox"
                        checked={form.show_on_home}
                        onChange={(e) => setForm((s) => ({ ...s, show_on_home: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900 flex-shrink-0"
                    />
                    <div className="text-xs leading-tight">
                        <span className="font-bold text-neutral-900 block">🏠 Mostrar en Home</span>
                        <span className="text-[11px] text-neutral-500">Sale en la portada.</span>
                    </div>
                </label>

                <label className="flex items-start gap-2.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer transition-colors">
                    <input
                        type="checkbox"
                        checked={form.is_accessory}
                        onChange={(e) => setForm((s) => ({ ...s, is_accessory: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 rounded text-sky-600 focus:ring-sky-500 flex-shrink-0"
                    />
                    <div className="text-xs leading-tight">
                        <span className="font-bold text-neutral-900 block">🎧 Es Accesorio</span>
                        <span className="text-[11px] text-neutral-500">Sale en /accessories.</span>
                    </div>
                </label>

                <label className="flex items-start gap-2.5 px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 cursor-pointer transition-colors">
                    <input
                        type="checkbox"
                        checked={form.is_outlet}
                        onChange={(e) => setForm((s) => ({ ...s, is_outlet: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 rounded text-red-600 focus:ring-red-500 flex-shrink-0"
                    />
                    <div className="text-xs leading-tight">
                        <span className="font-bold text-neutral-900 block">🔥 Outlet</span>
                        <span className="text-[11px] text-neutral-500">Franja de Outlet.</span>
                    </div>
                </label>
            </div>
        </div>

        {/* 2. Checklist compacto en 2x2 */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 space-y-2.5">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-neutral-500">
                Checklist para vender
            </h2>
            <ul className="grid grid-cols-2 gap-2">
                {checklist.map((item) => (
                    <li key={item.label} className="flex items-center gap-1.5 text-[11px]">
                        <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                                item.ok
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-amber-100 text-amber-700'
                            }`}
                        >
                            {item.ok ? '✓' : '!'}
                        </span>
                        <span className={item.ok ? 'text-neutral-800 font-semibold truncate' : 'text-amber-800 font-semibold truncate'}>
                            {item.label}
                        </span>
                    </li>
                ))}
            </ul>
        </div>

        {/* 3. Vista rápida compacta */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-3.5">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-neutral-50 border border-neutral-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                    {form.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={form.image_url} alt={form.name || 'Preview'} className="w-full h-full object-contain p-0.5" />
                    ) : (
                        <Icon name="PhotoIcon" size={18} className="text-neutral-300" />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-neutral-900 truncate">
                        {form.name.trim() || 'Nombre del producto'}
                    </p>
                    <p className="text-sm font-mono font-extrabold text-neutral-900">
                        {packsCount > 0 ? `${packsCount} kits configurados` : `$U ${displayCardPrice.toLocaleString('es-UY')}`}
                    </p>
                    {packsCount === 0 && displayCashPrice && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                            Transf.: $U {displayCashPrice.toLocaleString('es-UY')}
                        </p>
                    )}
                </div>
            </div>
        </div>
      </aside>
    </div>
    </div>
);
}