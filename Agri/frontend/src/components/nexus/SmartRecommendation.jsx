import React from 'react';
import { ArrowUpRight, Compass, Sparkles } from 'lucide-react';

export default function SmartRecommendation({ commodity, market, markets = [], onMarketChange, decision, onViewDetailed }) {
  const bestOpt = decision?.options
    ? [...decision.options].sort((a, b) => (b.net_revenue || 0) - (a.net_revenue || 0))[0]
    : null;
  const sellNow = decision?.options?.find((o) => o.action === 'SELL_NOW');
  const profitImprovement =
    bestOpt && sellNow ? Math.round((bestOpt.net_revenue || 0) - (sellNow.net_revenue || 0)) : null;

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <Compass className="h-5 w-5 text-emerald-400" /> Smart Market Recommendation
          </h2>
          <p className="text-xs text-slate-300">Net-revenue optimization for {commodity}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-[#d5e4cc] bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            <span>Your district</span>
            <select aria-label="Choose district for smart market recommendation" value={market} onChange={(e) => onMarketChange?.(e.target.value)} className="max-w-40 bg-transparent text-sm font-bold text-[#25392d] outline-none">
              {markets.map((item) => {
                const value = typeof item === 'string' ? item : item.market;
                const label = typeof item === 'string' ? item : (item.district || item.market);
                return <option key={value} value={value}>{label}</option>;
              })}
            </select>
          </label>
          {decision?.recommended_action && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" /> {decision.recommended_action.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      </div>

      {!decision || !bestOpt ? (
        <div className="py-6 text-xs text-slate-400">
          Recommendation data unavailable for {commodity} in {market}.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] text-slate-400">Recommended Market</div>
              <div className="mt-1 text-sm font-bold text-white">
                {bestOpt.target_market || market}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] text-slate-400">Expected Selling Price</div>
              <div className="mt-1 text-sm font-bold text-cyan-300">
                ₹{Math.round(bestOpt.expected_price_per_quintal || 0).toLocaleString()}/qtl
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] text-slate-400">Est. Net Revenue (50 qtl)</div>
              <div className="mt-1 text-sm font-bold text-emerald-400">
                ₹{Math.round(bestOpt.net_revenue || 0).toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="text-[11px] text-slate-400">Transport &amp; Handling</div>
              <div className="mt-1 text-sm font-bold text-amber-300">
                ₹{Math.round((bestOpt.transport_cost || 0) + (bestOpt.storage_cost || 0)).toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 col-span-2">
              <div className="text-[11px] text-slate-400">Profit Improvement vs Immediate Local Sale</div>
              <div className="mt-1 text-sm font-bold text-emerald-300">
                {profitImprovement !== null
                  ? `${profitImprovement >= 0 ? '+' : ''}₹${profitImprovement.toLocaleString()}`
                  : 'N/A'}
              </div>
            </div>
          </div>

          <p className="rounded-xl border border-emerald-500/20 bg-[#072e1e]/60 p-3 text-xs leading-relaxed text-slate-200">
            {decision.explanation || bestOpt.notes || 'Calculated using predicted mandi prices, transport costs, and storage/spoilage parameters.'}
          </p>

          <button
            onClick={onViewDetailed}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold tracking-wide text-[#041f14] shadow-[0_0_18px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400"
          >
            VIEW DETAILED ANALYSIS <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
