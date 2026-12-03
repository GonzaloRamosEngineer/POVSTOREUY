'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/ui/AppIcon';

interface ImageFramingModalProps {
  imageUrl: string;
  title?: string;
  onClose: () => void;
  onSave: (framedFile: File) => Promise<void>;
}

const BG_PRESETS = [
  { id: '#FFFFFF', label: 'Blanco' },
  { id: '#F5F5F5', label: 'Gris suave' },
  { id: '#111111', label: 'Negro' },
];

const OUTPUT_SIZE = 1200;

export default function ImageFramingModal({
  imageUrl,
  title = 'Encuadrar imagen en Zona Segura',
  onClose,
  onSave,
}: ImageFramingModalProps) {
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0); // porcentaje del lado (-50..50)
  const [offsetY, setOffsetY] = useState(0); // porcentaje del lado (-50..50)
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [showGuide, setShowGuide] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImgDims({ w: img.naturalWidth || 1200, h: img.naturalHeight || 1200 });
    };
    img.onerror = () => {
      setImgDims({ w: 1200, h: 1200 });
    };
    img.src = imageUrl;
  }, [imageUrl]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: offsetX,
      origOffsetY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dxPct = ((e.clientX - dragStateRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStateRef.current.startY) / rect.height) * 100;

    setOffsetX(Math.max(-60, Math.min(60, dragStateRef.current.origOffsetX + dxPct)));
    setOffsetY(Math.max(-60, Math.min(60, dragStateRef.current.origOffsetY + dyPct)));
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const applySafeZonePreset = () => {
    setScale(0.76);
    setOffsetX(0);
    setOffsetY(2);
  };

  const applyFitPreset = () => {
    setScale(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const applyCoverPreset = () => {
    if (!imgDims) {
      setScale(1.15);
      setOffsetX(0);
      setOffsetY(0);
      return;
    }
    const aspect = imgDims.w / imgDims.h;
    const coverScale = aspect > 1 ? aspect : 1 / aspect;
    setScale(Math.min(2.2, Math.max(1, Number(coverScale.toFixed(2)))));
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleExport = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () =>
          reject(
            new Error(
              'No pudimos leer esta imagen para recortarla (restricción de origen externo). Subila desde tu computadora.'
            )
          );
        img.src = imageUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas no disponible en este navegador.');

      // 1. Fondo del lienzo
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      // 2. Tamaño base object-contain dentro de 1200x1200
      const natW = loadedImg.naturalWidth || OUTPUT_SIZE;
      const natH = loadedImg.naturalHeight || OUTPUT_SIZE;
      const baseRatio = Math.min(OUTPUT_SIZE / natW, OUTPUT_SIZE / natH);
      const drawW = natW * baseRatio * scale;
      const drawH = natH * baseRatio * scale;

      const centerX = OUTPUT_SIZE / 2 + (offsetX / 100) * OUTPUT_SIZE;
      const centerY = OUTPUT_SIZE / 2 + (offsetY / 100) * OUTPUT_SIZE;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(loadedImg, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );
      if (!blob) throw new Error('No se pudo generar la imagen encuadrada.');

      const framedFile = new File([blob], `framed-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });

      await onSave(framedFile);
      onClose();
    } catch (err: any) {
      console.error('[ImageFramingModal] export error:', err);
      setErrorMsg(err?.message || 'Error al guardar el encuadre.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-neutral-950/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-heading font-bold text-neutral-900">
              {title}
            </h3>
            <p className="text-[11px] text-neutral-500">
              Arrastrá la imagen para moverla y ajustá el tamaño para que entre limpia en la Zona Segura (1200×1200 px).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            aria-label="Cerrar"
          >
            <Icon name="XMarkIcon" size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Lienzo interactivo 1:1 */}
          <div className="md:col-span-7 flex flex-col items-center gap-2.5">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative w-full max-w-[360px] aspect-square rounded-2xl overflow-hidden border-2 border-neutral-300 shadow-inner cursor-grab active:cursor-grabbing select-none touch-none"
              style={{ backgroundColor: bgColor }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Encuadre"
                draggable={false}
                className="w-full h-full object-contain pointer-events-none select-none"
                style={{
                  transform: `translate(${offsetX}%, ${offsetY}%) scale(${scale})`,
                  transformOrigin: 'center center',
                }}
              />

              {/* Guía visual de Zona Segura */}
              {showGuide && (
                <div className="pointer-events-none absolute inset-0 z-10">
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-extrabold uppercase shadow">
                    9% OFF
                  </span>
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-extrabold uppercase shadow">
                    BADGE
                  </span>
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-neutral-950/90 text-white text-[10px] font-extrabold uppercase shadow">
                    🏷️ AHORRÁS $U
                  </span>

                  <div className="absolute inset-x-6 top-11 bottom-10 rounded-xl border-2 border-dashed border-sky-500/80 bg-sky-500/[0.04] flex items-end justify-center pb-1.5">
                    <span className="px-2 py-0.5 rounded bg-sky-600/90 text-white text-[9px] font-bold uppercase tracking-wider">
                      Zona segura del producto
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between w-full max-w-[360px] text-[11px] text-neutral-500">
              <span>✋ Arrastrá para posicionar</span>
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="font-semibold text-neutral-700 hover:text-neutral-950 underline underline-offset-2"
              >
                {showGuide ? 'Ocultar guía' : 'Mostrar guía'}
              </button>
            </div>
          </div>

          {/* Controles */}
          <div className="md:col-span-5 space-y-4">
            {/* Presets de 1 clic */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                Ajuste rápido (1 clic)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={applySafeZonePreset}
                  className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold text-left transition-colors"
                >
                  🎯 Ajustar a Zona Segura (76% centrado)
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={applyFitPreset}
                    className="px-2.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-xs font-semibold transition-colors"
                  >
                    Encajar (100%)
                  </button>
                  <button
                    type="button"
                    onClick={applyCoverPreset}
                    className="px-2.5 py-2 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-xs font-semibold transition-colors"
                  >
                    Llenar cuadro
                  </button>
                </div>
              </div>
            </div>

            {/* Control de Zoom / Escala */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                  Tamaño / Zoom
                </label>
                <span className="text-xs font-mono font-bold text-neutral-900">
                  {Math.round(scale * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScale((s) => Math.max(0.4, Number((s - 0.05).toFixed(2))))}
                  className="w-8 h-8 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-sm font-bold text-neutral-700"
                >
                  −
                </button>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.02}
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="flex-1 accent-neutral-900"
                />
                <button
                  type="button"
                  onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.05).toFixed(2))))}
                  className="w-8 h-8 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-sm font-bold text-neutral-700"
                >
                  +
                </button>
              </div>
            </div>

            {/* Color de fondo del lienzo */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                Color de fondo (si achicás la foto)
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {BG_PRESETS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBgColor(bg.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                      bgColor.toUpperCase() === bg.id
                        ? 'border-neutral-900 bg-neutral-50 text-neutral-900 ring-1 ring-neutral-900/15'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20"
                      style={{ backgroundColor: bg.id }}
                    />
                    <span>{bg.label}</span>
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-600 cursor-pointer hover:border-neutral-300">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-3.5 h-3.5 border-0 p-0 bg-transparent cursor-pointer"
                  />
                  <span>Libre</span>
                </label>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {errorMsg}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-neutral-200 bg-neutral-50/70 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-neutral-100 text-xs font-semibold text-neutral-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60 inline-flex items-center gap-2"
          >
            {saving ? (
              <>
                <Icon name="ArrowPathIcon" size={14} className="animate-spin" />
                <span>Optimizando y guardando...</span>
              </>
            ) : (
              <span>Guardar encuadre (1200×1200)</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
