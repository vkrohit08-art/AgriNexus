import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { agriApi } from '../../services/api';

const BAR_PALETTE = [
  { front: '#22c55e', top: '#4ade80', side: '#15803d' },
  { front: '#0284c7', top: '#38bdf8', side: '#0369a1' },
  { front: '#f97316', top: '#fb923c', side: '#c2410c' },
  { front: '#ef4444', top: '#f87171', side: '#b91c1c' },
  { front: '#a855f7', top: '#c084fc', side: '#7e22ce' },
  { front: '#14b8a6', top: '#2dd4bf', side: '#0f766e' },
];

const CROP_ICON_SLUGS = {
  rice: 'rice',
  maize: 'maize',
  ragi: 'ragi',
  jowar: 'jowar',
  tur: 'tur',
  'bengal gram': 'bengal_gram',
  'green gram': 'green_gram',
  groundnut: 'groundnut',
  soybean: 'soybean',
  cotton: 'cotton',
  sugarcane: 'sugarcane',
  onion: 'onion',
  tomato: 'tomato',
  potato: 'potato',
  'green chilli': 'green_chilli',
};

function getCropIconUrl(cropName) {
  const key = (cropName || '').trim().toLowerCase();
  const slug = CROP_ICON_SLUGS[key];
  return slug ? `/crops/${slug}.png` : null;
}

// 3D-styled isometric column bar inspired by Image 2
function Bar3DShape(props) {
  const { x, y, width, height, index } = props;
  if (!width || !height || height <= 0) return null;
  const palette = BAR_PALETTE[index % BAR_PALETTE.length];
  const depth = Math.min(12, width * 0.25);

  const frontPath = `M${x},${y} h${width} v${height} h-${width} Z`;
  const topPath = `M${x},${y} L${x + depth},${y - depth} h${width} L${x + width},${y} Z`;
  const sidePath = `M${x + width},${y} L${x + width + depth},${y - depth} v${height} L${x + width},${y + height} Z`;

  return (
    <g>
      <path d={sidePath} fill={palette.side} />
      <path d={topPath} fill={palette.top} />
      <path d={frontPath} fill={palette.front} />
    </g>
  );
}

// Renders the matching botanical crop icon from Image 3 on top of each bar
function CropIconLabel(props) {
  const { x, y, width, value, index, barRows } = props;
  const row = barRows?.[index];
  if (!row || y === undefined) return null;
  const iconUrl = getCropIconUrl(row.crop);
  const cx = x + width / 2 + 4;
  const cy = y - 26;

  return (
    <g>
      {iconUrl && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={17}
            fill="#f8fafc"
            stroke={BAR_PALETTE[index % BAR_PALETTE.length].top}
            strokeWidth={2}
          />
          <image
            href={iconUrl}
            x={cx - 12}
            y={cy - 12}
            width={24}
            height={24}
            preserveAspectRatio="xMidYMid meet"
          />
        </>
      )}
      <text
        x={cx}
        y={cy - 22}
        textAnchor="middle"
        fill="#e2e8f0"
        fontSize={10}
        fontWeight={700}
      >
        ₹{Math.round(value || 0).toLocaleString()}
      </text>
    </g>
  );
}

function PriceTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div
      style={{
        backgroundColor: '#061224',
        border: '1px solid rgba(52,211,153,0.6)',
        borderRadius: 10,
        color: '#f8fafc',
        padding: '10px 12px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
      }}
    >
      <div style={{ color: '#ffffff', fontWeight: 700, marginBottom: 6 }}>{label}</div>
      {payload.filter((item) => item.value != null).map((item) => (
        <div
          key={item.dataKey || item.name}
          style={{ display: 'flex', gap: 12, justifyContent: 'space-between', fontSize: 12 }}
        >
          <span style={{ color: '#cbd5e1' }}>
            {item.dataKey === 'price' ? 'Modal Price' : item.name}
          </span>
          <strong style={{ color: '#ffffff' }}>
            ₹{Number(item.value).toLocaleString('en-IN')} /qtl
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function MarketPriceChart({ market, availableCrops = [], selectedCrop }) {
  const [viewMode, setViewMode] = useState('bars'); // 'bars' (Image 2+3) | 'lines'
  const [selectedCrops, setSelectedCrops] = useState(['Potato', 'Tomato', 'Onion', 'Rice']);
  const [historyDays, setHistoryDays] = useState(45);
  const [lineRows, setLineRows] = useState([]);
  const [barRows, setBarRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (selectedCrop && !selectedCrops.includes(selectedCrop)) {
      setSelectedCrops((prev) => [selectedCrop, ...prev.slice(0, 4)]);
    }
  }, [selectedCrop]);

  useEffect(() => {
    let active = true;
    if (!selectedCrops.length) {
      setLineRows([]);
      setBarRows([]);
      return;
    }
    setLoading(true);
    Promise.all(
      selectedCrops.map((crop) =>
        agriApi
          .forecast(crop, market, 7, historyDays)
          .then((res) => ({
            crop,
            currentPrice: res.current_modal_price,
            historical: res.historical || [],
          }))
          .catch(() => ({ crop, currentPrice: null, historical: [] }))
      )
    )
      .then((seriesList) => {
        if (!active) return;

        // Build Bar Chart rows (sorted ascending like Image 2 staircase, or actual values)
        const bars = seriesList
          .filter((s) => typeof s.currentPrice === 'number')
          .map((s) => ({
            crop: s.crop,
            price: s.currentPrice,
            icon: getCropIconUrl(s.crop),
          }))
          .sort((a, b) => a.price - b.price);
        setBarRows(bars);

        // Build Line Chart rows
        const byDate = {};
        seriesList.forEach(({ crop, historical }) => {
          historical.forEach((pt) => {
            if (!byDate[pt.date]) byDate[pt.date] = { date: pt.date.slice(5) };
            byDate[pt.date][crop] = pt.modal_price;
          });
        });
        setLineRows(
          Object.keys(byDate)
            .sort()
            .map((d) => byDate[d])
        );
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
        : [...prev.slice(0, 5), crop]
    );
  };

  const cropChoices = Array.from(
    new Set(['Onion', 'Tomato', 'Potato', 'Rice', 'Maize', ...availableCrops])
  );

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <BarChart3 className="h-5 w-5 text-emerald-400" /> Crop Price Comparison ({market})
          </h2>
          <p className="text-xs text-slate-300">
            {viewMode === 'bars'
              ? 'Latest modal prices (Rs/quintal) with crop botanical icons'
              : 'Daily historical modal prices (Rs/quintal)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex rounded-lg border border-emerald-500/30 bg-[#061224] p-0.5">
            <button
              onClick={() => setViewMode('bars')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                viewMode === 'bars'
                  ? 'bg-emerald-500 text-[#041f14]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Crop Bars
            </button>
            <button
              onClick={() => setViewMode('lines')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                viewMode === 'lines'
                  ? 'bg-emerald-500 text-[#041f14]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" /> Trend Lines
            </button>
          </div>

          {viewMode === 'lines' && (
            <select
              value={historyDays}
              onChange={(e) => setHistoryDays(Number(e.target.value))}
              className="rounded-lg border border-emerald-500/30 bg-[#061224] px-2.5 py-1 text-slate-200 focus:outline-none"
            >
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={45}>45 Days</option>
              <option value={90}>90 Days</option>
            </select>
          )}
        </div>
      </div>

      {/* Crop selector pills with small botanical icons */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {cropChoices.map((c) => {
          const active = selectedCrops.includes(c);
          const iconUrl = getCropIconUrl(c);
          return (
            <button
              key={c}
              onClick={() => toggleCrop(c)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                active
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              {iconUrl && (
                <img
                  src={iconUrl}
                  alt={c}
                  className="h-3.5 w-3.5 rounded-full bg-white/90 object-contain p-0.5"
                />
              )}
              {c}
            </button>
          );
        })}
      </div>

      <div className="h-80 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Loading crop price data...
          </div>
        ) : viewMode === 'bars' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barRows} margin={{ top: 56, right: 20, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
              <XAxis dataKey="crop" tick={{ fontSize: 11, fill: '#e2e8f0', fontWeight: 600 }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip
                cursor={{ fill: 'rgba(52, 211, 153, 0.08)' }}
                content={<PriceTooltip />}
              />
              <Bar dataKey="price" shape={<Bar3DShape />} maxBarSize={54}>
                {barRows.map((entry, idx) => (
                  <Cell key={entry.crop} fill={BAR_PALETTE[idx % BAR_PALETTE.length].front} />
                ))}
                <LabelList
                  dataKey="price"
                  content={(props) => <CropIconLabel {...props} barRows={barRows} />}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineRows}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={['auto', 'auto']} />
              <Tooltip
                content={<PriceTooltip />}
              />
              {selectedCrops.map((crop, idx) => (
                <Line
                  key={crop}
                  type="monotone"
                  dataKey={crop}
                  stroke={BAR_PALETTE[idx % BAR_PALETTE.length].top}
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
