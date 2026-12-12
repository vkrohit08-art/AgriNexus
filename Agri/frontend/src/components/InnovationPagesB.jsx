import React, { useEffect, useState } from 'react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { agriApi } from '../services/api';
import { SectionCard, StatusPill } from './CorePages';
import RedistributionMap from './RedistributionMap';

// MODULE 5: FARMER-SPECIFIC PROFIT INTELLIGENCE
export function FarmerProfitPage({ commodity, market, markets }) {
  const [form, setForm] = useState({
    quantity_quintals: 45,
    grade: 'A',
    storage_available_quintals: 30,
    transport_budget: 25000,
    max_distance_km: 600,
  });
  const [res, setRes] = useState(null);

  const run = () => {
    agriApi
      .farmerProfit({
        commodity,
        current_location: market,
        ...form,
      })
      .then(setRes);
  };

  useEffect(() => {
    run();
  }, [commodity, market]);

  return (
    <SectionCard
      title="Farmer-Specific Profit Intelligence"
      subtitle="Personalized ranked market recommendations tailored to crop grade, quantity, storage, and transport budget"
      badge="Module 5"
    >
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <label className="text-xs">
          <span className="font-medium text-slate-600">Quantity (qtl)</span>
          <input type="number" value={form.quantity_quintals} onChange={(e) => setForm({ ...form, quantity_quintals: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
        <label className="text-xs">
          <span className="font-medium text-slate-600">Quality Grade</span>
          <select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5">
            <option value="A">Grade A (+5%)</option>
            <option value="B">Grade B (Base)</option>
            <option value="C">Grade C (-10%)</option>
          </select>
        </label>
        <label className="text-xs">
          <span className="font-medium text-slate-600">Avail. Storage (qtl)</span>
          <input type="number" value={form.storage_available_quintals} onChange={(e) => setForm({ ...form, storage_available_quintals: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
        <label className="text-xs">
          <span className="font-medium text-slate-600">Transport Budget (₹)</span>
          <input type="number" value={form.transport_budget} onChange={(e) => setForm({ ...form, transport_budget: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
        <label className="text-xs">
          <span className="font-medium text-slate-600">Max Distance (km)</span>
          <input type="number" value={form.max_distance_km} onChange={(e) => setForm({ ...form, max_distance_km: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
      </div>
      <button onClick={run} className="mb-4 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
        Rank Suitable Markets
      </button>

      {res && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-navy-900">
              <tr>
                <th className="p-2.5">Rank</th>
                <th className="p-2.5">Market</th>
                <th className="p-2.5">Dist.</th>
                <th className="p-2.5">Eff. Price</th>
                <th className="p-2.5">Transport</th>
                <th className="p-2.5">Spoilage Loss</th>
                <th className="p-2.5">Net Revenue</th>
                <th className="p-2.5">Diff vs Best</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {res.ranked_markets.map((m, idx) => (
                <tr key={m.market} className={idx === 0 ? 'bg-emerald-50/60 font-semibold' : ''}>
                  <td className="p-2.5">#{idx + 1}</td>
                  <td className="p-2.5 text-navy-900">{m.market}</td>
                  <td className="p-2.5">{m.distance_km} km</td>
                  <td className="p-2.5">₹{m.effective_price_per_qtl}</td>
                  <td className="p-2.5">₹{m.transport_cost.toLocaleString()}</td>
                  <td className="p-2.5 text-rose-600">₹{m.expected_spoilage_loss.toLocaleString()}</td>
                  <td className="p-2.5 font-bold text-emerald-700">₹{m.net_revenue.toLocaleString()}</td>
                  <td className="p-2.5 text-slate-600">₹{m.profit_diff_vs_best.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

// MODULE 6: COLLECTIVE FARMER TRANSPORT OPTIMIZER
export function CollectiveTransportPage({ commodity, markets }) {
  const [capacity, setCapacity] = useState(100);
  const [sharedCost, setSharedCost] = useState(6500);
  const [farmers, setFarmers] = useState([
    { name: 'Ramesh K.', location: 'Hubballi', commodity, quantity_quintals: 35, destination_market: 'Bengaluru' },
    { name: 'Suresh P.', location: 'Davanagere', commodity, quantity_quintals: 40, destination_market: 'Bengaluru' },
    { name: 'Anita M.', location: 'Hubballi', commodity, quantity_quintals: 20, destination_market: 'Bengaluru' },
  ]);
  const [res, setRes] = useState(null);

  const optimize = (list = farmers) => {
    agriApi
      .collectiveTransport({
        vehicle_capacity_quintals: capacity,
        shared_vehicle_cost: sharedCost,
        farmers: list,
      })
      .then(setRes);
  };

  useEffect(() => {
    const updated = farmers.map((f) => ({ ...f, commodity }));
    setFarmers(updated);
    optimize(updated);
  }, [commodity]);

  const addFarmer = () => {
    setFarmers([
      ...farmers,
      { name: `Farmer ${farmers.length + 1}`, location: 'Hubballi', commodity, quantity_quintals: 15, destination_market: 'Bengaluru' },
    ]);
  };

  return (
    <SectionCard
      title="Collective Farmer Transport Optimizer"
      subtitle="Combines compatible farmer loads to share truck capacity and reduce per-farmer transport cost"
      badge="Module 6"
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="text-xs">
          <span className="font-medium text-slate-600">Vehicle Capacity (qtl)</span>
          <input type="number" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="mt-1 block w-36 rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
        <label className="text-xs">
          <span className="font-medium text-slate-600">Shared Vehicle Cost (₹)</span>
          <input type="number" value={sharedCost} onChange={(e) => setSharedCost(Number(e.target.value))} className="mt-1 block w-36 rounded-lg border border-slate-300 px-2.5 py-1.5" />
        </label>
        <button onClick={addFarmer} className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-sky-200">
          <Plus className="h-3.5 w-3.5" /> Add Farmer
        </button>
        <button onClick={() => optimize()} className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800">
          Optimize Group Transport
        </button>
      </div>

      <div className="mb-4 space-y-2">
        {farmers.map((f, idx) => (
          <div key={idx} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs sm:grid-cols-5">
            <input value={f.name} onChange={(e) => { const c = [...farmers]; c[idx].name = e.target.value; setFarmers(c); }} className="rounded border border-slate-300 px-2 py-1" placeholder="Farmer Name" />
            <select value={f.location} onChange={(e) => { const c = [...farmers]; c[idx].location = e.target.value; setFarmers(c); }} className="rounded border border-slate-300 px-2 py-1">
              {markets.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input type="number" value={f.quantity_quintals} onChange={(e) => { const c = [...farmers]; c[idx].quantity_quintals = Number(e.target.value); setFarmers(c); }} className="rounded border border-slate-300 px-2 py-1" />
            <select value={f.destination_market} onChange={(e) => { const c = [...farmers]; c[idx].destination_market = e.target.value; setFarmers(c); }} className="rounded border border-slate-300 px-2 py-1">
              {markets.map((m) => <option key={m} value={m}>To: {m}</option>)}
            </select>
            <button onClick={() => setFarmers(farmers.filter((_, i) => i !== idx))} className="inline-flex items-center justify-center rounded bg-rose-50 text-rose-600 hover:bg-rose-100">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {res?.groups?.map((g, idx) => (
        <div key={idx} className={`rounded-xl border p-4 text-xs ${g.capacity_violated ? 'border-rose-300 bg-rose-50' : 'border-emerald-200 bg-emerald-50/40'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-navy-900 text-sm">
              {g.commodity} → {g.destination_market} ({g.farmers_count} Farmers)
            </div>
            <span className={`rounded-full px-2.5 py-0.5 font-bold ${g.recommended ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
              {g.recommended ? `Saves ₹${g.total_estimated_savings.toLocaleString()}` : 'Not Recommended'}
            </span>
          </div>
          <p className="mt-1 text-slate-700">{g.reason}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>Total Qty: <strong>{g.total_quantity_quintals} / {g.vehicle_capacity_quintals} qtl</strong></div>
            <div>Utilization: <strong>{g.vehicle_utilization_pct}%</strong></div>
            <div>Individual Total: <strong>₹{g.total_individual_cost.toLocaleString()}</strong></div>
            <div>Shared Cost: <strong>₹{g.shared_vehicle_cost.toLocaleString()}</strong></div>
          </div>
        </div>
      ))}
    </SectionCard>
  );
}

// MODULE 7: EXPLAINABLE AI RECOMMENDATION ENGINE
export function ExplainableAiPage({ commodity, market }) {
  const [res, setRes] = useState(null);
  useEffect(() => {
    agriApi.explainableAi(commodity, market, 50).then(setRes);
  }, [commodity, market]);

  if (!res) return <div className="p-8 text-sm text-slate-500">Generating transparent recommendation explanation...</div>;

  return (
    <div className="space-y-5">
      <SectionCard
        title={`Explainable AI Recommendation — ${commodity} (${market})`}
        subtitle={res.model_explainability.method}
        badge="Module 7"
      >
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-navy-900">
          <div className="text-sm font-bold">Decision: {res.recommended_action} ({res.recommended_market})</div>
          <p className="mt-1">{res.why_selected}</p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 text-sm font-bold text-navy-900">Transparent Cost &amp; Revenue Attribution</h3>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between"><dt className="text-slate-500">Expected Selling Price</dt><dd className="font-semibold">₹{res.financial_breakdown.expected_selling_price}/qtl</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Transportation Expense</dt><dd className="font-semibold text-rose-600">-₹{res.financial_breakdown.transportation_expense.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Storage Expense</dt><dd className="font-semibold text-rose-600">-₹{res.financial_breakdown.storage_expense.toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Expected Spoilage Loss</dt><dd className="font-semibold text-rose-600">-₹{res.financial_breakdown.expected_spoilage_loss.toLocaleString()}</dd></div>
              <div className="flex justify-between border-t pt-2 text-sm"><dt className="font-bold text-navy-900">Expected Net Revenue</dt><dd className="font-bold text-emerald-700">₹{res.financial_breakdown.net_revenue.toLocaleString()}</dd></div>
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-2 text-sm font-bold text-navy-900">Top Model Feature Importances</h3>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={res.model_explainability.top_factors} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="feature" type="category" width={95} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="importance" fill="#0a192f" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

// MODULE 8: PREDICTION CONFIDENCE AND RISK-AWARE SELLING
export function ForecastReliabilityPage({ commodity, market }) {
  const [fc, setFc] = useState(null);
  useEffect(() => {
    agriApi.forecast(commodity, market, 7, 60).then(setFc);
  }, [commodity, market]);

  if (!fc) return <div className="p-8 text-sm text-slate-500">Loading model reliability &amp; baseline comparison...</div>;

  return (
    <SectionCard
      title={`Prediction Confidence & Baseline Comparison — ${commodity} (${market})`}
      subtitle={`${fc.model_name} vs ${fc.baseline_model}`}
      badge="Module 8"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-4">
        <div className="rounded-xl bg-sky-50 p-3 text-xs"><div className="text-slate-500">ML Model MAE</div><div className="mt-1 text-xl font-bold text-emerald-700">₹{fc.metrics.model_mae}</div></div>
        <div className="rounded-xl bg-sky-50 p-3 text-xs"><div className="text-slate-500">Naive Baseline MAE</div><div className="mt-1 text-xl font-bold text-navy-900">₹{fc.metrics.naive_mae}</div></div>
        <div className="rounded-xl bg-sky-50 p-3 text-xs"><div className="text-slate-500">ML Model RMSE</div><div className="mt-1 text-xl font-bold text-navy-900">₹{fc.metrics.model_rmse}</div></div>
        <div className="rounded-xl bg-sky-50 p-3 text-xs"><div className="text-slate-500">Reliability</div><div className="mt-1"><StatusPill status={fc.metrics.prediction_reliability} /></div></div>
      </div>

      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <strong>Prediction Uncertainty Note:</strong> {fc.uncertainty_note}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-sky-50 text-navy-900">
            <tr>
              <th className="p-2.5">Forecast Date</th>
              <th className="p-2.5">Predicted Price</th>
              <th className="p-2.5">Lower Estimate</th>
              <th className="p-2.5">Upper Estimate</th>
              <th className="p-2.5">Record Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {fc.forecast.map((f) => (
              <tr key={f.date}>
                <td className="p-2.5 font-semibold">{f.date}</td>
                <td className="p-2.5 font-bold text-emerald-700">₹{f.predicted_price}</td>
                <td className="p-2.5">₹{f.lower_estimate}</td>
                <td className="p-2.5">₹{f.upper_estimate}</td>
                <td className="p-2.5"><span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold">{f.record_type}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

// MODULE 9: CROP MOVEMENT OPPORTUNITY DETECTOR
export function RedistributionPage({ commodity }) {
  const [cap, setCap] = useState(15);
  const [res, setRes] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [routesByKey, setRoutesByKey] = useState({});
  const [routeErrorsByKey, setRouteErrorsByKey] = useState({});
  const [routingLoading, setRoutingLoading] = useState(false);

  useEffect(() => {
    setSelectedIndex(0);
    setRoutesByKey({});
    setRouteErrorsByKey({});
    agriApi.redistribution(commodity, cap).then(async (data) => {
      setRes(data);
      const ops = data?.opportunities || [];
      if (ops.length === 0) return;

      setRoutingLoading(true);
      const newRoutes = {};
      const newErrors = {};
      await Promise.all(
        ops.map(async (op) => {
          const key = `${op.source_market}::${op.destination_market}`;
          if (op.source_market === op.destination_market) {
            newErrors[key] = 'Source and destination markets are identical.';
            return;
          }
          if (!op.source_verified || !op.destination_verified) {
            newErrors[key] = `Location verification warning: unverified APMC coordinates for ${
              !op.source_verified ? op.source_market : op.destination_market
            }.`;
            return;
          }
          try {
            const route = await agriApi.roadRoute(op.source_market, op.destination_market);
            newRoutes[key] = route;
          } catch (err) {
            newErrors[key] = err.message || 'OSRM road routing failed.';
          }
        })
      );
      setRoutesByKey(newRoutes);
      setRouteErrorsByKey(newErrors);
      setRoutingLoading(false);
    });
  }, [commodity, cap]);

  const ops = res?.opportunities || [];
  const selectedOp = ops[selectedIndex] || null;
  const selectedKey = selectedOp ? `${selectedOp.source_market}::${selectedOp.destination_market}` : '';
  const selectedRoute = selectedKey ? routesByKey[selectedKey] : null;
  const selectedError = selectedKey ? routeErrorsByKey[selectedKey] : null;
  const unverifiedNodes = (res?.market_nodes || []).filter((n) => !n.verified);

  return (
    <div className="space-y-5">
      <SectionCard
        title={`Crop Movement Opportunity Detector — ${commodity}`}
        subtitle="Verified APMC wholesale market locations with OSRM road-based routing from surplus to deficit mandis"
        badge="Module 9 | Road-Routed Recommendations"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-semibold text-navy-900">Vehicle Capacity (tonnes):</span>
            <input type="number" value={cap} onChange={(e) => setCap(Math.max(1, Number(e.target.value)))} className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5" />
          </label>
          <div className="text-slate-600">
            Surplus Markets: <strong>{res?.surplus_markets_count ?? 0}</strong> | Deficit Markets: <strong>{res?.deficit_markets_count ?? 0}</strong>
            {routingLoading && <span className="ml-2 text-sky-700 font-semibold">Fetching OSRM road routes...</span>}
          </div>
        </div>

        {unverifiedNodes.length > 0 && (
          <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Location Verification Warning:</strong> Excluded unverified APMC coordinates from map routing:{' '}
            {unverifiedNodes.map((n) => n.market).join(', ')}.
          </div>
        )}

        {selectedError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <strong>Route Validation / Routing Error:</strong> {selectedError}
          </div>
        )}

        {res && (
          <RedistributionMap
            marketNodes={res.market_nodes}
            opportunities={ops}
            routesByKey={routesByKey}
            selectedIndex={selectedIndex}
            onSelectOpportunity={setSelectedIndex}
          />
        )}

        {selectedOp && (
          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-navy-900">
                Selected Route: {selectedOp.source_market_name} → {selectedOp.destination_market_name}
              </div>
              <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                {selectedRoute ? selectedRoute.routing_provider : 'Route Unavailable'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div><div className="text-slate-500">Road Distance</div><div className="font-bold text-navy-900">{selectedRoute ? `${selectedRoute.road_distance_km} km` : 'Unavailable'}</div></div>
              <div><div className="text-slate-500">Est. Travel Duration</div><div className="font-bold text-navy-900">{selectedRoute ? `${Math.floor(selectedRoute.travel_duration_minutes / 60)}h ${Math.round(selectedRoute.travel_duration_minutes % 60)}m` : 'Unavailable'}</div></div>
              <div><div className="text-slate-500">Transfer Quantity</div><div className="font-bold text-navy-900">{selectedOp.transfer_quantity_tonnes} t ({selectedOp.transfer_quantity_quintals} qtl)</div></div>
              <div><div className="text-slate-500">Transportation Cost</div><div className="font-bold text-navy-900">₹{selectedOp.transportation_cost.toLocaleString()}</div></div>
              <div><div className="text-slate-500">Expected Net Benefit</div><div className="font-bold text-emerald-700">₹{selectedOp.estimated_net_benefit.toLocaleString()}</div></div>
              <div><div className="text-slate-500">Price Spread</div><div className="font-bold text-navy-900">₹{selectedOp.price_spread_per_qtl}/qtl</div></div>
            </div>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-navy-900">
              <tr>
                <th className="p-2.5">Source (Surplus)</th>
                <th className="p-2.5">Destination (Deficit)</th>
                <th className="p-2.5">Road Distance / Time</th>
                <th className="p-2.5">Transfer Qty</th>
                <th className="p-2.5">Transport Cost</th>
                <th className="p-2.5">Est. Net Benefit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ops.length === 0 ? (
                <tr><td colSpan={6} className="p-4 text-center text-slate-500">No economically net-positive redistribution pairs found for {commodity} right now.</td></tr>
              ) : (
                ops.map((op, i) => {
                  const key = `${op.source_market}::${op.destination_market}`;
                  const r = routesByKey[key];
                  const isSel = i === selectedIndex;
                  return (
                    <tr
                      key={key}
                      onClick={() => setSelectedIndex(i)}
                      className={`cursor-pointer transition ${isSel ? 'bg-blue-50 font-semibold' : 'hover:bg-slate-50'}`}
                    >
                      <td className="p-2.5 font-semibold text-emerald-700">{op.source_market_name || op.source_market}</td>
                      <td className="p-2.5 font-semibold text-rose-700">{op.destination_market_name || op.destination_market}</td>
                      <td className="p-2.5">
                        {r
                          ? `${r.road_distance_km} km (${Math.floor(r.travel_duration_minutes / 60)}h ${Math.round(r.travel_duration_minutes % 60)}m)`
                          : routeErrorsByKey[key]
                          ? 'Unverified / Error'
                          : 'Loading...'}
                      </td>
                      <td className="p-2.5">{op.transfer_quantity_tonnes} t ({op.transfer_quantity_quintals} qtl)</td>
                      <td className="p-2.5">₹{op.transportation_cost.toLocaleString()}</td>
                      <td className="p-2.5 font-bold text-emerald-700">₹{op.estimated_net_benefit.toLocaleString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

// MODULE 10: DATA RELIABILITY & MARKET INTELLIGENCE SCORE
export function DataQualityPage({ commodity }) {
  const [res, setRes] = useState(null);
  useEffect(() => {
    agriApi.dataQuality(commodity).then(setRes);
  }, [commodity]);

  return (
    <SectionCard
      title={`Data Reliability & Market Intelligence Score — ${commodity}`}
      subtitle={res?.note || 'Evaluates completeness, duplicates, invalid prices, and freshness'}
      badge="Module 10"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-sky-50 text-navy-900">
            <tr>
              <th className="p-2.5">Market</th>
              <th className="p-2.5">Crop</th>
              <th className="p-2.5">Last Updated</th>
              <th className="p-2.5">Missing %</th>
              <th className="p-2.5">Duplicates</th>
              <th className="p-2.5">Completeness</th>
              <th className="p-2.5">Quality Score</th>
              <th className="p-2.5">Reliability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(res?.records || []).map((r, i) => (
              <tr key={i} className="hover:bg-slate-50">
                <td className="p-2.5 font-semibold text-navy-900">{r.market}</td>
                <td className="p-2.5">{r.commodity}</td>
                <td className="p-2.5">{r.last_updated}</td>
                <td className="p-2.5">{r.missing_data_pct}%</td>
                <td className="p-2.5">{r.duplicate_record_count}</td>
                <td className="p-2.5">{r.data_completeness_pct}%</td>
                <td className="p-2.5 font-bold">{r.quality_score}/100</td>
                <td className="p-2.5"><StatusPill status={r.reliability_category} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}
