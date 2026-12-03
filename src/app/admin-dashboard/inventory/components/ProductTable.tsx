'use client';

import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

export type ProductRow = {
  id: string;
  slug?: string | null;
  name: string;
  model: string;
  price: number;
  original_price: number | null;
  cash_price?: number | null;
  card_price?: number | null;
  stock_count: number;
  stock_status: string;
  is_active: boolean;
  is_accessory?: boolean;
  show_on_home?: boolean;
  is_outlet?: boolean;
  packs_count?: number;
  updated_at: string;
  image_url: string;
  colors?: { name: string; hex: string; stock?: number }[];
};

export default function ProductTable({
  products,
  onEdit,
  onDeactivate,
}: {
  products: ProductRow[];
  onEdit: (id: string) => void;
  onDeactivate: (id: string) => void;
}) {
  if (!products.length) {
    return (
      <div className="p-12 text-center text-sm text-neutral-500 border-2 border-dashed border-neutral-200 rounded-xl bg-neutral-50/70">
        <Icon name="ArchiveBoxIcon" size={32} className="mx-auto mb-3 text-neutral-300" />
        No hay productos en esta vista.
      </div>
    );
  }

  const money = (n: number) => {
    const rounded = Math.round(n);
    return `$U ${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  };

  const statusBadge = (p: ProductRow) => {
    if (!p.is_active) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-600 text-xs font-semibold border border-neutral-200">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
          Pausado
        </span>
      );
    }
    if (p.stock_count === 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          Sin stock
        </span>
      );
    }
    if (p.stock_count <= 5) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          Bajo stock
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Publicado
      </span>
    );
  };

  return (
    <div className="overflow-hidden border border-neutral-200/80 rounded-xl bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left">
          <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="py-2.5 px-3.5 font-semibold">Producto</th>
              <th className="py-2.5 px-3.5 font-semibold">Dónde aparece</th>
              <th className="py-2.5 px-3.5 font-semibold">Precio</th>
              <th className="py-2.5 px-3.5 font-semibold text-center">Stock</th>
              <th className="py-2.5 px-3.5 font-semibold">Estado</th>
              <th className="py-2.5 px-3.5 font-semibold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {products.map((p) => {
              const displayCardPrice = Number(p.card_price || p.price || 0);
              const displayCashPrice =
                p.cash_price != null && Number(p.cash_price) > 0 && Number(p.cash_price) < displayCardPrice
                  ? Number(p.cash_price)
                  : null;
              const publicUrl = p.slug ? `/products/${p.slug}` : null;

              return (
                <tr key={p.id} className="hover:bg-neutral-50/80 transition-colors">
                  {/* Producto + Foto */}
                  <td className="py-2 px-3.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onEdit(p.id)}
                        className="relative w-10 h-10 rounded-lg overflow-hidden border border-neutral-200 bg-white p-0.5 flex-shrink-0 hover:border-neutral-400 transition-colors"
                      >
                        {p.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="w-full h-full object-contain rounded-lg"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-amber-50 text-amber-500">
                            <Icon name="PhotoIcon" size={16} />
                          </div>
                        )}
                      </button>

                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onEdit(p.id)}
                          className="font-semibold text-neutral-900 hover:text-red-600 transition-colors text-left truncate block max-w-[240px]"
                        >
                          {p.name}
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {p.model && (
                            <span className="text-[11px] text-neutral-500 font-mono">
                              {p.model}
                            </span>
                          )}
                          {!p.image_url && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                              Sin foto
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Dónde aparece (visibilidad + kits) */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1.5">
                      {(p.packs_count ?? 0) > 0 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-900 text-white text-[11px] font-semibold">
                          {p.packs_count} {p.packs_count === 1 ? 'kit' : 'kits'}
                        </span>
                      )}
                      {p.is_accessory && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-semibold">
                          Accesorios
                        </span>
                      )}
                      {p.show_on_home && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-semibold">
                          Home
                        </span>
                      )}
                      {p.is_outlet && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold">
                          Outlet
                        </span>
                      )}
                      {!p.is_accessory && !p.show_on_home && !p.is_outlet && !(p.packs_count ?? 0) && (
                        <span className="text-xs text-neutral-400">Solo link directo</span>
                      )}
                    </div>
                  </td>

                  {/* Precio */}
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-semibold text-neutral-900">
                      {money(displayCardPrice)}
                    </div>
                    {displayCashPrice && (
                      <div className="text-[11px] font-mono text-emerald-700">
                        Transf. {money(displayCashPrice)}
                      </div>
                    )}
                  </td>

                  {/* Stock + variantes */}
                  <td className="py-3.5 px-4 text-center">
                    <div
                      className={`text-sm font-mono font-bold ${
                        p.stock_count === 0 ? 'text-red-600' : 'text-neutral-900'
                      }`}
                    >
                      {p.stock_count}
                    </div>
                    {p.colors && p.colors.length > 0 && (
                      <div className="flex items-center justify-center gap-1 mt-1">
                        {p.colors.map((c, i) => (
                          <span
                            key={i}
                            title={`${c.name}: ${c.stock ?? 0}`}
                            className="w-3 h-3 rounded-full border border-black/15 inline-block"
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </td>

                  {/* Estado */}
                  <td className="py-3.5 px-4">{statusBadge(p)}</td>

                  {/* Acciones SIEMPRE visibles */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold transition-colors"
                      >
                        <Icon name="PencilIcon" size={13} />
                        <span>Editar</span>
                      </button>

                      {publicUrl && p.is_active && (
                        <Link
                          href={publicUrl}
                          target="_blank"
                          className="p-1.5 bg-white border border-neutral-200 rounded-lg text-neutral-600 hover:text-neutral-900 hover:border-neutral-300 transition-colors"
                          title="Ver en tienda"
                        >
                          <Icon name="ArrowTopRightOnSquareIcon" size={15} />
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeactivate(p.id)}
                        className={`px-2.5 py-1.5 bg-white border rounded-lg text-xs font-semibold transition-colors ${
                          p.is_active
                            ? 'border-neutral-200 text-neutral-600 hover:text-red-600 hover:border-red-200'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                        title={p.is_active ? 'Pausar publicación' : 'Publicar producto'}
                      >
                        {p.is_active ? 'Pausar' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
