import React from 'react';
import { AlertTriangle, ArrowUpRight, Bell } from 'lucide-react';

export default function AlertPanel({ commodity, alertsData, supplyDemand, onNavigateAlerts }) {
  const rawAlerts = alertsData?.alerts || [];
  const refDate = supplyDemand?.latest_date || new Date().toISOString().slice(0, 10);

  const severityBadge = (sev) => {
    const s = (sev || '').toUpperCase();
    if (s.includes('HIGH')) return 'border-rose-400/50 bg-rose-500/20 text-rose-300';
    if (s.includes('MEDIUM') || s.includes('MODERATE')) return 'border-amber-400/50 bg-amber-500/20 text-amber-300';
    return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300';
  };

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <Bell className="h-5 w-5 text-amber-400" /> Real-Time Market Alerts
          </h2>
          <p className="text-xs text-slate-300">Saturation, surplus &amp; price volatility signals for {commodity}</p>
        </div>
        <button
          onClick={onNavigateAlerts}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline"
        >
          All Alerts <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {rawAlerts.length === 0 ? (
        <div className="py-6 text-xs text-slate-400">No active market alerts returned by backend.</div>
      ) : (
        <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
          {rawAlerts.slice(0, 6).map((a, idx) => (
            <button
              key={`${a.market}-${idx}`}
              onClick={onNavigateAlerts}
              className="flex w-full items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left transition hover:border-emerald-400/40 hover:bg-white/10"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <div className="text-xs font-bold text-white">
                    {a.alert_title || `${a.risk_level} — ${commodity} (${a.market})`}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {commodity} • {a.market} • {a.reason || `Storage utilization ${a.storage_utilization_pct ?? '-'}%`}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400">Timestamp: {refDate}</div>
                </div>
              </div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${severityBadge(a.risk_level)}`}>
                {a.risk_level}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
