import React, { useEffect, useState } from 'react';
import { AlertOctagon, CheckCircle2, Cpu, Leaf, ShieldAlert, Truck, Warehouse } from 'lucide-react';
import { agriApi } from '../services/api';
import { SectionCard, StatusPill } from './CorePages';
import { useTranslation } from '../i18n';

// MODULE 1: SMART SELL-STORE-TRANSPORT DECISION ENGINE
export function SmartSellingPage({ commodity, market, markets = [], onMarketChange }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    quantity_quintals: 50,
    storage_available_quintals: 50,
    storage_days: 7,
    storage_cost_per_quintal_day: 4.5,
    handling_cost_per_quintal: 25,
    local_transport_cost: 750,
    other_expenses: 200,
  });
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);

  const runDecision = () => {
    setLoading(true);
    agriApi
      .sellStoreTransport({
        commodity,
        current_market: market,
        ...form,
      })
      .then(setRes)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    runDecision();
  }, [commodity, market]);

  return (
    <div className="space-y-5">
      <SectionCard
        title={t('Smart Sell – Store – Transport Decision Engine')}
        subtitle={t('Evaluates Sell Now, Store & Sell Later, and Transport to Another Market side by side')}
        badge={t('Module 1')}
      >
        <div className="mb-4 max-w-sm">
          <label className="block text-xs">
            <span className="font-medium text-slate-600">{t('Your district / starting market')}</span>
            <select
              aria-label="Choose your district for Smart Sell"
              value={market}
              onChange={(event) => onMarketChange?.(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {markets.map((item) => {
                const value = typeof item === 'string' ? item : item.market;
                const label = typeof item === 'string' ? item : (item.district || item.market);
                return <option key={value} value={value}>{t(label)}</option>;
              })}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 mb-4">
          {[
              ['quantity_quintals', 'Quantity (qtl)'],
            ['storage_available_quintals', 'Avail. Storage (qtl)'],
            ['storage_days', 'Storage Days'],
            ['storage_cost_per_quintal_day', 'Storage ₹/qtl/day'],
            ['handling_cost_per_quintal', 'Handling ₹/qtl'],
            ['local_transport_cost', 'Local Trans. ₹'],
            ['other_expenses', 'Other Exp. ₹'],
          ].map(([key, label]) => (
            <label key={key} className="block text-xs">
              <span className="font-medium text-slate-600">{t(label)}</span>
              <input
                type="number"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-700 focus:outline-none"
              />
            </label>
          ))}
        </div>
        <button
          onClick={runDecision}
          disabled={loading}
          className="smart-sell-recalculate rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
        >
          {loading ? t('Evaluating...') : t('Recalculate Optimal Action')}
        </button>

        {res && (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-5 w-5" /> {t('Recommended:')} {t(res.recommended_label)}
              </div>
              <p className="mt-1">{res.explanation}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {res.options.map((opt) => {
                const isRec = opt.action === res.recommended_action;
                return (
                  <div
                    key={opt.action}
                    className={`rounded-xl border p-4 ${
                      !opt.feasible
                        ? 'border-rose-200 bg-rose-50/50 opacity-85'
                        : isRec
                        ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-navy-900">{opt.label}</span>
                      {isRec && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          BEST OPTION
                        </span>
                      )}
                      {!opt.feasible && (
                        <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          INFEASIBLE
                        </span>
                      )}
                    </div>
                    <div className="mt-2 text-2xl font-extrabold text-navy-900">
                      ₹{opt.net_revenue.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-500">{t('Expected Net Revenue')} ({t(opt.market)})</div>

                    {opt.infeasible_reason && (
                      <div className="mt-2 rounded bg-rose-100 p-2 text-[11px] text-rose-800">
                        {opt.infeasible_reason}
                      </div>
                    )}

                    <dl className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs">
                      <div className="flex justify-between"><dt className="text-slate-500">{t('Price Used')}</dt><dd>₹{opt.price_used}/qtl</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">{t('Gross Revenue')}</dt><dd>₹{opt.gross_revenue.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">{t('Transport Cost')}</dt><dd>-₹{opt.transport_cost.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">{t('Storage Cost')}</dt><dd>-₹{opt.storage_cost.toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">{t('Handling & Other')}</dt><dd>-₹{(opt.handling_cost + opt.other_expenses).toLocaleString()}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Spoilage Loss</dt><dd className="text-rose-600">-₹{opt.spoilage_loss.toLocaleString()}</dd></div>
                    </dl>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg bg-sky-50 p-3 text-xs text-navy-900">
              <strong>Assumptions &amp; Uncertainty:</strong> Model MAE = ₹{res.assumptions.prediction_uncertainty_mae}/qtl. {res.assumptions.uncertainty_note}
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// MODULE 2: CROP PERISHABILITY-AWARE RECOMMENDATION ENGINE
export function PerishabilityPage({ commodity, market }) {
  const [qty, setQty] = useState(40);
  const [harvestDate, setHarvestDate] = useState(new Date(Date.now() - 86400000).toISOString().slice(0, 10));
  const [condition, setCondition] = useState('ambient');
  const [res, setRes] = useState(null);

  const run = () => {
    agriApi
      .perishability({
        commodity,
        quantity_quintals: qty,
        source_market: market,
        harvest_date: harvestDate,
        storage_condition: condition,
      })
      .then(setRes);
  };

  useEffect(() => {
    run();
  }, [commodity, market, condition]);

  return (
    <div className="space-y-5">
      <SectionCard
        title="Crop Perishability-Aware Recommendation Engine"
        subtitle="Crop-specific shelf life, spoilage decay during transit, and net-revenue after quantity loss"
        badge="Module 2"
      >
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="text-xs">
            <span className="font-medium text-slate-600">Quantity (qtl)</span>
            <input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-1 block w-28 rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </label>
          <label className="text-xs">
            <span className="font-medium text-slate-600">Harvest Date</span>
            <input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </label>
          <label className="text-xs">
            <span className="font-medium text-slate-600">Storage Condition</span>
            <select value={condition} onChange={(e) => setCondition(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-2.5 py-1.5">
              <option value="ambient">Ambient / Open</option>
              <option value="cold">Cold Storage</option>
            </select>
          </label>
          <button onClick={run} className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
            Analyze Spoilage
          </button>
        </div>

        {res && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-lg bg-sky-50 p-3 text-xs"><div className="text-slate-500">Perishability Tier</div><div className="mt-1 font-bold text-navy-900">{res.perishability_tier}</div></div>
              <div className="rounded-lg bg-sky-50 p-3 text-xs"><div className="text-slate-500">Total Shelf Life</div><div className="mt-1 font-bold text-navy-900">{res.shelf_life_days} days</div></div>
              <div className="rounded-lg bg-sky-50 p-3 text-xs"><div className="text-slate-500">Remaining Life</div><div className="mt-1 font-bold text-emerald-700">{res.remaining_shelf_life_days} days</div></div>
              <div className="rounded-lg bg-sky-50 p-3 text-xs"><div className="text-slate-500">Daily Spoilage Rate</div><div className="mt-1 font-bold text-amber-700">{res.daily_spoilage_rate_pct}%/day</div></div>
              <div className="rounded-lg bg-emerald-50 p-3 text-xs"><div className="text-slate-500">Best Market</div><div className="mt-1 font-bold text-emerald-800">{res.best_market?.market}</div></div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-sky-50 text-navy-900">
                  <tr>
                    <th className="p-2.5">Destination</th>
                    <th className="p-2.5">Distance / Transit</th>
                    <th className="p-2.5">Initial Qty</th>
                    <th className="p-2.5">Qty After Transit</th>
                    <th className="p-2.5">Spoilage %</th>
                    <th className="p-2.5">Financial Loss</th>
                    <th className="p-2.5">Net Revenue</th>
                    <th className="p-2.5">Shelf Life OK</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.market_comparisons.map((m) => (
                    <tr key={m.market} className="hover:bg-slate-50">
                      <td className="p-2.5 font-semibold text-navy-900">{m.market}</td>
                      <td className="p-2.5">{m.distance_km} km ({m.transit_hours}h)</td>
                      <td className="p-2.5">{m.initial_quantity_qtl} qtl</td>
                      <td className="p-2.5 font-semibold">{m.expected_quantity_after_transport_qtl} qtl</td>
                      <td className="p-2.5 text-amber-700">{m.expected_spoilage_pct}%</td>
                      <td className="p-2.5 text-rose-600">₹{m.estimated_financial_loss.toLocaleString()}</td>
                      <td className="p-2.5 font-bold text-emerald-700">₹{m.net_revenue_after_spoilage.toLocaleString()}</td>
                      <td className="p-2.5">{m.feasible_within_shelf_life ? 'Yes' : 'No (Expired)'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// MODULE 3: MANDI DIGITAL TWIN - FUTURE MARKET SIMULATOR
export function DigitalTwinPage({ commodity, market }) {
  const [params, setParams] = useState({
    arrival_change_pct: 30,
    demand_change_pct: 0,
    storage_reduction_pct: 0,
    transport_increase_pct: 0,
    market_disruption: false,
  });
  const [res, setRes] = useState(null);

  const simulate = (override = params) => {
    agriApi
      .digitalTwin({
        commodity,
        target_market: market,
        markets: ['Hubballi', 'Bengaluru', 'Belagavi', 'Davanagere', 'Mysuru'],
        ...override,
      })
      .then(setRes);
  };

  useEffect(() => {
    simulate();
  }, [commodity, market]);

  const applyPreset = (preset) => {
    const next = { ...params, ...preset };
    setParams(next);
    simulate(next);
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title={`Mandi Digital Twin — What-If Market Simulator (${market})`}
        subtitle="Simulates primary shock & spillover effects across connected regional mandis"
        badge="Module 3 | Simulated Scenario"
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <button onClick={() => applyPreset({ arrival_change_pct: 30, demand_change_pct: 0, market_disruption: false })} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-sky-200">+30% Arrivals</button>
          <button onClick={() => applyPreset({ arrival_change_pct: 0, demand_change_pct: -20, market_disruption: false })} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-sky-200">-20% Demand</button>
          <button onClick={() => applyPreset({ arrival_change_pct: 0, demand_change_pct: 20, market_disruption: false })} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-sky-200">+20% Demand</button>
          <button onClick={() => applyPreset({ storage_reduction_pct: 40 })} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-sky-200">-40% Storage Cap</button>
          <button onClick={() => applyPreset({ transport_increase_pct: 25 })} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-sky-200">+25% Transport Cost</button>
          <button onClick={() => applyPreset({ market_disruption: !params.market_disruption })} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${params.market_disruption ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'}`}>
            {params.market_disruption ? 'Disruption Active' : 'Simulate Disruption'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-4">
          {[
            ['arrival_change_pct', 'Arrivals Δ (%)'],
            ['demand_change_pct', 'Demand Δ (%)'],
            ['storage_reduction_pct', 'Storage Reduction (%)'],
            ['transport_increase_pct', 'Transport Cost Δ (%)'],
          ].map(([k, lbl]) => (
            <label key={k} className="text-xs">
              <span className="font-medium text-slate-600">{lbl}</span>
              <input
                type="number"
                value={params[k]}
                onChange={(e) => setParams({ ...params, [k]: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </label>
          ))}
        </div>
        <button onClick={() => simulate()} className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
          Run Digital Twin Simulation
        </button>

        {res && (
          <div className="mt-5 space-y-3">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Simulation Disclaimer:</strong> {res.disclaimer}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-sky-50 text-navy-900">
                  <tr>
                    <th className="p-2.5">Market</th>
                    <th className="p-2.5">Role / Spillover</th>
                    <th className="p-2.5">Orig. Supply / Demand</th>
                    <th className="p-2.5">Sim. Supply / Demand</th>
                    <th className="p-2.5">Orig. Pred. Price</th>
                    <th className="p-2.5">Sim. Pred. Price</th>
                    <th className="p-2.5">Sim. Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {res.markets.map((m) => (
                    <tr key={m.market} className={m.is_target ? 'bg-sky-50/60 font-medium' : ''}>
                      <td className="p-2.5 font-bold text-navy-900">{m.market}</td>
                      <td className="p-2.5 text-slate-600">{m.spillover_note}</td>
                      <td className="p-2.5">{m.original.supply_tonnes} / {m.original.demand_tonnes} t</td>
                      <td className="p-2.5">{m.simulated.supply_tonnes} / {m.simulated.demand_tonnes} t</td>
                      <td className="p-2.5">₹{m.original.predicted_price}</td>
                      <td className="p-2.5 font-bold">
                        ₹{m.simulated.predicted_price}{' '}
                        <span className={m.simulated.price_change_pct >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                          ({m.simulated.price_change_pct > 0 ? '+' : ''}{m.simulated.price_change_pct}%)
                        </span>
                      </td>
                      <td className="p-2.5"><StatusPill status={m.simulated.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// MODULE 4: MARKET SATURATION EARLY WARNING SYSTEM
export function SaturationAlertsPage({ commodity }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    agriApi.saturationAlerts(commodity).then(setData).finally(() => setLoading(false));
  }, [commodity]);

  if (loading) return <div className="p-8 text-sm text-slate-500">Evaluating multi-factor market saturation risks...</div>;

  return (
    <SectionCard
      title={`Market Saturation Early Warning System — ${commodity}`}
      subtitle="Multi-factor risk classification using supply-demand gap, storage utilization, arrival growth, and predicted price trend"
      badge="Module 4"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(data?.alerts || []).map((a) => (
          <div key={a.market} className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-navy-900">{a.market}</h3>
                <span className="text-xs text-slate-500">{a.commodity}</span>
              </div>
              <StatusPill status={a.risk_level} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-sky-50/70 p-2.5 text-xs">
              <div><div className="text-slate-500">Gap</div><div className="font-bold">{a.supply_demand_diff_tonnes} t/d</div></div>
              <div><div className="text-slate-500">Storage Util</div><div className="font-bold">{a.storage_utilization_pct}%</div></div>
              <div><div className="text-slate-500">Price Trend</div><div className="font-bold">{a.predicted_price_movement_pct}%</div></div>
            </div>
            <p className="mt-2.5 text-xs text-slate-700"><strong>Reason:</strong> {a.reason}</p>
            <p className="mt-1 text-xs text-navy-900"><strong>Suggested Action:</strong> {a.suggested_action}</p>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
