'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useCampaign } from '@/components/campaign/CampaignProvider';
import DynamicStoryRenderer, {
  StoryBlock,
} from '@/app/product-details/components/DynamicStoryRenderer';
import TechSpecsTable from '@/app/product-details/components/TechSpecsTable';
import ProductReviewsSection from '@/app/product-details/components/ProductReviewsSection';
import ProductFAQ from '@/app/product-details/components/ProductFAQ';
import type { AppReview } from '@/lib/reviews';

type TabKey = 'description' | 'specs' | 'reviews' | 'faq';

interface ProductTabsSectionProps {
  description?: string | null;
  features?: string[] | string | null;
  storyContent?: StoryBlock[] | null;
  techSpecs?: any;
  reviews: AppReview[];
  faqs?: any[] | null;
}

function normalizeFeatures(features: string[] | string | null | undefined): string[] {
  if (!features) return [];
  if (Array.isArray(features)) return features.filter(Boolean);
  if (typeof features === 'string') {
    try {
      const parsed = JSON.parse(features);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {}
    return features
      .split(/\r?\n|•/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function renderFormattedParagraph(text: string, idx: number) {
  // Soporta negritas **texto** sin peligro XSS
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return (
    <p key={idx} className="text-sm sm:text-[15px] text-neutral-700 leading-relaxed">
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={i} className="font-bold text-neutral-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </p>
  );
}

export default function ProductTabsSection({
  description,
  features,
  storyContent,
  techSpecs,
  reviews,
  faqs,
}: ProductTabsSectionProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('description');
  const { preset: campaignPreset } = useCampaign();

  const featureList = normalizeFeatures(features);
  const hasSpecs = Boolean(
    techSpecs &&
      (Array.isArray(techSpecs)
        ? techSpecs.length > 0
        : typeof techSpecs === 'object' && Object.keys(techSpecs).length > 0)
  );
  const hasFaqs = Array.isArray(faqs) && faqs.length > 0;

  // Permite que el clic en las estrellas de arriba active directo la pestaña Reseñas
  useEffect(() => {
    const onSelectTab = (e: Event) => {
      const custom = e as CustomEvent<TabKey>;
      if (custom.detail) {
        setActiveTab(custom.detail);
      }
    };
    window.addEventListener('pdp-select-tab', onSelectTab);
    return () => window.removeEventListener('pdp-select-tab', onSelectTab);
  }, []);

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'description', label: 'Descripción' },
    ...(hasSpecs ? [{ id: 'specs' as TabKey, label: 'Especificaciones' }] : []),
    {
      id: 'reviews',
      label: reviews.length > 0 ? `Reseñas (${reviews.length})` : 'Reseñas',
    },
    ...(hasFaqs ? [{ id: 'faq' as TabKey, label: 'Preguntas' }] : []),
  ];

  const paragraphs = (description || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="pdp-tabs"
      className="max-w-6xl mx-auto px-4 pt-4 pb-10 sm:pb-14 scroll-mt-28"
    >
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-[0_2px_14px_rgba(0,0,0,0.04)] overflow-hidden">
        {/* Barra de pestañas */}
        <div
          role="tablist"
          aria-label="Información del producto"
          className="flex items-center overflow-x-auto border-b border-neutral-200 px-3 sm:px-6 gap-1 sm:gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 sm:px-5 py-3.5 sm:py-4 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'text-neutral-900'
                    : 'text-neutral-500 hover:text-neutral-800'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className={`absolute inset-x-3 sm:inset-x-4 bottom-0 h-[2.5px] rounded-full ${campaignPreset.accentBgClass}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Contenido de la pestaña activa */}
        <div className="p-5 sm:p-8">
          {activeTab === 'description' && (
            <div className="space-y-6">
              {paragraphs.length > 0 && (
                <div className="space-y-3 max-w-3xl">
                  {paragraphs.map((p, idx) => renderFormattedParagraph(p, idx))}
                </div>
              )}

              {featureList.length > 0 && (
                <div className="pt-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 mb-3">
                    Puntos destacados
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {featureList.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-neutral-700 bg-neutral-50 rounded-xl px-3.5 py-2.5 border border-neutral-100"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {storyContent && storyContent.length > 0 && (
                <div className="pt-4 border-t border-neutral-100">
                  <DynamicStoryRenderer content={storyContent} />
                </div>
              )}

              {paragraphs.length === 0 &&
                featureList.length === 0 &&
                (!storyContent || storyContent.length === 0) && (
                  <p className="text-sm text-neutral-500">
                    No hay descripción adicional disponible para este producto.
                  </p>
                )}
            </div>
          )}

          {activeTab === 'specs' && hasSpecs && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-heading font-extrabold text-neutral-900">
                  Todo lo que tu cámara puede hacer
                </h3>
                <p className="text-xs sm:text-sm text-neutral-500 mt-0.5">
                  Especificaciones y prestaciones clave para tus grabaciones.
                </p>
              </div>
              <TechSpecsTable specs={techSpecs} />
            </div>
          )}

          {activeTab === 'reviews' && (
            <div id="reviews">
              <ProductReviewsSection reviews={reviews} />
            </div>
          )}

          {activeTab === 'faq' && hasFaqs && (
            <div id="faq">
              <ProductFAQ faqs={faqs!} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
