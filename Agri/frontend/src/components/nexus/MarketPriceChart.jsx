import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { agriApi } from '../../services/api';

const CROP_COLORS = ['#34d399', '#fbbf24', '#38bdf8', '#f472b6', '#a78bfa'];

export default function MarketPriceChart({ market, availableCrops = [], selectedCrop }) {
  const [selectedCrops, setSelectedCrops] = useState(['Onion', 'Tomato', 'Potato']);
  const [historyDays, setHistoryDays] = useState(45);
  const [chartRows, setChartRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedCrop && !selectedCrops.includes(selectedCrop)) {
      setSelectedCrops((prev) => [selectedCrop, ...prev.slice(0, 2)]);
    }
  }, [selectedCrop]);

  useEffect(() => {
    let active = true;
    if (!selectedCrops.length) {
      setChartRows([]);
      return;
    }
    setLoading(true);
    Promise.all(
      selectedCrops.map((crop) =>
        agriApi
          .forecast(crop, market, 7, historyDays)
          .then((res) => ({ crop, historical: res.historical || [] }))
          .catch(() => ({ crop, historical: [] }))
      )
    )
      .then((seriesList) => {
        if (!active) return;
        const byDate = {};
        seriesList.forEach(({ crop, historical }) => {
          historical.forEach((pt) => {
            if (!byDate[pt.date]) byDate[pt.date] = { date: pt.date.slice(5) };
            byDate[pt.date][crop] = pt.modal_price;
          });
        });
        const sorted = Object.keys(byDate)
          .sort()
          .map((d) => byDate[d]);
        setChartRows(sorted);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [market, selectedCrops, historyDays]);

  const toggleCrop = (crop) => {
    setSelectedCrops((prev) =>
      prev.includes(crop)
        ? prev.length > 1
          ? prev.filter((c) => c !== crop)
          : prev
        : [...prev.slice(0, 3), crop]
    );
  };

  const cropChoices = Array.from(new Set(['Onion', 'Tomato', 'Potato', ...availableCrops])).slice(0, 8);

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <TrendingUp className="h-5 w-5 text-emerald-400" /> Market Price Trend ({market})
          </h2>
          <p className="text-xs text-slate-300">Daily historical modal prices (Rs/quintal)</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={historyDays}
            onChange={(e) => setHistoryDays(Number(e.target.value))}
            className="rounded-lg border border-emerald-500/30 bg-[#061224] px-2.5 py-1 text-slate-200 focus:outline-none"
          >
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={45}>Last 45 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {cropChoices.map((c) => {
          const active = selectedCrops.includes(c);
          return (
            <button
              key={c}
              onClick={() => toggleCrop(c)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                active
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      <div className="h-72 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Loading historical price series...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartRows}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#061224',
                  borderColor: 'rgba(52,211,153,0.4)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {selectedCrops.map((crop, idx) => (
                <Line
                  key={crop}
                  type="monotone"
                  dataKey={crop}
                  stroke={CROP_COLORS[idx % CROP_COLORS.length]}
                  strokeWidth={2.5}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
