import React from 'react';
import { useTranslation } from '../../i18n';

export default function SupplyDemandStatus({ supplyDemand, activeFilter, onFilterChange }) {
  const { t } = useTranslation();
  const markets = supplyDemand?.markets || [];
  const excess = markets.filter((m) => (m.status || '').toUpperCase().includes('SURPLUS'));
  const balanced = markets.filter((m) => (m.status || '').toUpperCase().includes('BALANCED'));
  const shortage = markets.filter((m) => (m.status || '').toUpperCase().includes('SHORTAGE'));

  const cards = [
    {
      key: 'SURPLUS',
      title: 'GREEN – EXCESS SUPPLY',
      items: excess,
      border: 'border-emerald-400/40 hover:border-emerald-400',
      activeRing: 'ring-2 ring-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.3)]',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
      dot: 'bg-emerald-400',
    },
    {
      key: 'BALANCED',
      title: 'YELLOW – BALANCED MARKET',
      items: balanced,
      border: 'border-amber-400/40 hover:border-amber-400',
      activeRing: 'ring-2 ring-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.3)]',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
      dot: 'bg-amber-400',
    },
    {
      key: 'SHORTAGE',
      title: 'RED – SUPPLY SHORTAGE',
      items: shortage,
      border: 'border-rose-400/40 hover:border-rose-400',
      activeRing: 'ring-2 ring-rose-400 shadow-[0_0_24px_rgba(244,63,94,0.3)]',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
      dot: 'bg-rose-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((c) => {
        const isSelected = activeFilter === c.key;
        const totalGap = c.items.reduce((acc, m) => acc + (m.supply_gap_tonnes || 0), 0);
        const names = c.items.map((m) => t(m.market)).join(', ') || t('None');
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onFilterChange(isSelected ? 'ALL' : c.key)}
            className={`nexus-glass rounded-2xl p-4 text-left transition ${c.border} ${
              isSelected ? c.activeRing : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-white">
                <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                {t(c.title)}
              </div>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${c.badge}`}>
                {c.items.length} {t('Markets')}
              </span>
            </div>

            <div className="mt-2.5 text-xs text-slate-300">
              <span className="text-slate-400">{t('Markets')}: </span>
              <span className="font-medium text-white">{names}</span>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">{t('Net Supply Gap:')}</span>
              <span className="font-bold text-cyan-300">
                {totalGap > 0 ? `+${totalGap.toFixed(1)}` : totalGap.toFixed(1)} {t('t/day')}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
