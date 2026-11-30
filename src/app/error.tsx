'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[POV Store] Unhandled route error:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-[#F9F9F9]">
      <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 shadow-sm p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto font-black text-xl">
          !
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-black text-neutral-900 tracking-tight">
            Ocurrió un inconveniente al cargar la página
          </h1>
          <p className="text-sm text-neutral-600">
            Podés reintentar ahora mismo o volver al inicio de la tienda.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-bold uppercase tracking-wider transition-colors"
          >
            Reintentar
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-neutral-300 hover:bg-neutral-50 text-neutral-800 text-sm font-bold uppercase tracking-wider transition-colors"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
