'use client';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Film,
  Info,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import WatchHowItRecordsSection from '@/app/homepage/components/WatchHowItRecordsSection';
import { adminFetch, AdminFetchError } from '@/lib/api/adminFetch';
import {
  HomeShowcaseConfig,
  MAX_SHOWCASE_ITEMS,
  ShowcaseVideoItem,
  parseVideoSource,
} from '@/lib/hero/heroConfig';

interface ShowcaseEditorTabProps {
  showcase: HomeShowcaseConfig;
  onChange: (next: HomeShowcaseConfig) => void;
}

export default function ShowcaseEditorTab({
  showcase,
  onChange,
}: ShowcaseEditorTabProps) {
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetIdxRef = useRef<number | null>(null);

  const updateItem = (idx: number, patch: Partial<ShowcaseVideoItem>) => {
    const nextItems = showcase.items.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...showcase, items: nextItems });
  };

  const addItem = () => {
    if (showcase.items.length >= MAX_SHOWCASE_ITEMS) return;
    const nextNum = showcase.items.length + 1;
    onChange({
      ...showcase,
      items: [
        ...showcase.items,
        {
          id: `clip-${Date.now()}`,
          title: `Ejemplo ${nextNum}`,
          subtitle: 'Descripción corta del uso',
          duration: '0:15',
          sourceUrl: '',
        },
      ],
    });
  };

  const removeItem = (idx: number) => {
    if (showcase.items.length <= 1) return;
    onChange({
      ...showcase,
      items: showcase.items.filter((_, i) => i !== idx),
    });
  };

  const triggerUpload = (idx: number) => {
    targetIdxRef.current = idx;
    fileInputRef.current?.click();
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const idx = targetIdxRef.current;
    if (!file || idx === null) return;

    setUploadingIdx(idx);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await adminFetch<{
        ok: true;
        mediaType: 'image' | 'video';
        mediaUrl: string;
      }>('/api/admin/hero/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.mediaType !== 'video') {
        toast.error('Subí un archivo de video (MP4 o WebM).');
        return;
      }

      updateItem(idx, { sourceUrl: res.mediaUrl });
      toast.success('Video subido. Recordá tocar "Guardar y publicar".');
    } catch (err) {
      const msg =
        err instanceof AdminFetchError ? err.message : 'No se pudo subir el video.';
      toast.error(msg);
    } finally {
      setUploadingIdx(null);
      targetIdxRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm"
        onChange={handleVideoFileChange}
        className="hidden"
      />

      {/* COLUMNA IZQUIERDA: VISTA PREVIA + GUÍA */}
      <div className="lg:col-span-7 lg:sticky lg:top-6 space-y-4">
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 lg:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-neutral-900">
                Vista previa — Sección &ldquo;Mirá cómo graba&rdquo;
              </h2>
              <p className="text-xs text-neutral-500">
                Aparece en la home justo antes de &ldquo;Completá tu kit&rdquo;.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                showcase.enabled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-neutral-100 text-neutral-600'
              }`}
            >
              {showcase.enabled ? 'Visible en home' : 'Oculta'}
            </span>
          </div>

          {showcase.enabled ? (
            <WatchHowItRecordsSection config={showcase} compact />
          ) : (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 py-12 text-center text-xs text-neutral-500">
              La sección está desactivada. Activá el interruptor a la derecha para mostrarla en la
              home.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-neutral-600 space-y-1 leading-relaxed">
            <p className="font-semibold text-neutral-900">
              Formatos compatibles para cada tarjeta vertical (9:16):
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>
                <strong>Instagram Reel / Post público:</strong> pegá el link directo (ej.{' '}
                <code className="bg-neutral-100 px-1 rounded">
                  https://www.instagram.com/reel/...
                </code>
                ) y se incrusta automáticamente.
              </li>
              <li>
                <strong>YouTube Shorts:</strong> pegá el link de Shorts y carga liviano al tocar
                Play.
              </li>
              <li>
                <strong>Video MP4 / WebM propio:</strong> subilo directo desde el botón{' '}
                <em>Subir MP4</em> para una reproducción 100% limpia sin marcos de redes (ideal
                vertical 9:16, 10–20 s, &lt; 10 MB).
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* COLUMNA DERECHA: CONTROLES */}
      <div className="lg:col-span-5 space-y-4">
        {/* Cabecera y estado */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
                Mostrar sección en la home
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Prendé o apagá el bloque de videos reales.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showcase.enabled}
              onClick={() => onChange({ ...showcase, enabled: !showcase.enabled })}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                showcase.enabled ? 'bg-red-600' : 'bg-neutral-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  showcase.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Título de la sección
              </label>
              <input
                type="text"
                maxLength={80}
                value={showcase.title}
                onChange={(e) => onChange({ ...showcase, title: e.target.value })}
                placeholder="Mirá cómo graba"
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">Subtítulo</label>
              <input
                type="text"
                maxLength={160}
                value={showcase.subtitle}
                onChange={(e) => onChange({ ...showcase, subtitle: e.target.value })}
                placeholder="Sin editar ni filtrar, tal cual sale de la cámara."
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>
          </div>
        </div>

        {/* Lista de tarjetas */}
        <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
              Videos ({showcase.items.length}/{MAX_SHOWCASE_ITEMS})
            </h3>
            {showcase.items.length < MAX_SHOWCASE_ITEMS && (
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar video
              </button>
            )}
          </div>

          <div className="space-y-4">
            {showcase.items.map((item, idx) => {
              const parsed = parseVideoSource(item.sourceUrl);
              const isUploadingThis = uploadingIdx === idx;

              return (
                <div
                  key={item.id || idx}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-neutral-900 text-white text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-neutral-800">
                        {item.title || `Video ${idx + 1}`}
                      </span>
                      {parsed.kind === 'instagram' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-pink-50 text-pink-700 border border-pink-200">
                          <CheckCircle2 className="w-3 h-3" /> Instagram Reel
                        </span>
                      )}
                      {parsed.kind === 'youtube' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                          <CheckCircle2 className="w-3 h-3" /> YouTube
                        </span>
                      )}
                      {parsed.kind === 'video' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Film className="w-3 h-3" /> MP4 directo
                        </span>
                      )}
                    </div>

                    {showcase.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar tarjeta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Título
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={item.title}
                        onChange={(e) => updateItem(idx, { title: e.target.value })}
                        placeholder="Ej: En moto"
                        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                        Duración
                      </label>
                      <input
                        type="text"
                        maxLength={10}
                        value={item.duration}
                        onChange={(e) => updateItem(idx, { duration: e.target.value })}
                        placeholder="0:15"
                        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-mono text-neutral-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                      Subtítulo / contexto
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={item.subtitle}
                      onChange={(e) => updateItem(idx, { subtitle: e.target.value })}
                      placeholder="Ej: Rambla de Montevideo, collar al pecho"
                      className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-neutral-600">
                        Link de Instagram / YouTube o video MP4
                      </label>
                      <button
                        type="button"
                        disabled={isUploadingThis}
                        onClick={() => triggerUpload(idx)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        {isUploadingThis ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Upload className="w-3 h-3" />
                        )}
                        {isUploadingThis ? 'Subiendo...' : 'Subir MP4'}
                      </button>
                    </div>
                    <input
                      type="url"
                      value={item.sourceUrl}
                      onChange={(e) => updateItem(idx, { sourceUrl: e.target.value })}
                      placeholder="https://www.instagram.com/reel/... o MP4"
                      className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-mono text-neutral-800"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
