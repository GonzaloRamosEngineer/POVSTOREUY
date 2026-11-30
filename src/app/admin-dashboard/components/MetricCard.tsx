import Icon from '@/components/ui/AppIcon';

export type MetricTone = 'neutral' | 'emerald' | 'amber' | 'red';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: string;
  tone?: MetricTone;
  badge?: string;
}

const TONE_STYLES: Record<
  MetricTone,
  { iconBg: string; iconText: string; badge: string }
> = {
  neutral: {
    iconBg: 'bg-neutral-100',
    iconText: 'text-neutral-700',
    badge: 'bg-neutral-100 text-neutral-700',
  },
  emerald: {
    iconBg: 'bg-emerald-50',
    iconText: 'text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
  amber: {
    iconBg: 'bg-amber-50',
    iconText: 'text-amber-600',
    badge: 'bg-amber-50 text-amber-700 border border-amber-200',
  },
  red: {
    iconBg: 'bg-red-50',
    iconText: 'text-red-600',
    badge: 'bg-red-50 text-red-700 border border-red-200',
  },
};

export default function MetricCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'neutral',
  badge,
}: MetricCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            {title}
          </p>
          <p className="text-2xl lg:text-3xl font-heading font-extrabold text-neutral-900 mt-1.5 tracking-tight">
            {value}
          </p>
        </div>
        <div
          className={`flex items-center justify-center w-11 h-11 rounded-xl flex-shrink-0 ${styles.iconBg}`}
        >
          <Icon name={icon as any} size={22} className={styles.iconText} variant="solid" />
        </div>
      </div>

      {(subtitle || badge) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
          {subtitle && <p className="text-xs text-neutral-500">{subtitle}</p>}
          {badge && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${styles.badge}`}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
