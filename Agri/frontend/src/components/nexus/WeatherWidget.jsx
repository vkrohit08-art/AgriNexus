import React, { useEffect, useState } from 'react';
import { CloudRain, Droplets, MapPin, Sprout, Thermometer, Wind } from 'lucide-react';
import { agriApi } from '../../services/api';

const ALERT_BADGE = {
  Green: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Yellow: 'bg-amber-100 text-amber-900 border-amber-200',
  Orange: 'bg-orange-100 text-orange-900 border-orange-200',
  Red: 'bg-rose-100 text-rose-800 border-rose-200',
};

export default function WeatherWidget({ market, commodity }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let active = true;
    agriApi
      .weatherDashboard(market, commodity)
      .then((res) => {
        if (active) {
          setData(res);
          setErr('');
        }
      })
      .catch((e) => active && setErr(e.message));
    return () => {
      active = false;
    };
  }, [market, commodity]);

  const cur = data?.weather?.current;
  const level = data?.evaluation?.alert_level || 'Green';

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between border-b border-[#dce8d4] pb-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#21392c] sm:text-lg">
            <Sprout className="h-5 w-5 text-[#21875b]" /> Weather &amp; Crop Health
          </h2>
          <p className="flex items-center gap-1 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-[#21875b]" /> {market}, Karnataka • {commodity}
          </p>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ALERT_BADGE[level] || ALERT_BADGE.Green}`}>
          {data ? `${level} Alert` : err ? 'Offline' : 'Loading…'}
        </span>
      </div>

      {cur ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3">
              <div className="flex items-center gap-1 text-[11px] text-slate-500"><Thermometer className="h-3.5 w-3.5 text-[#21875b]" /> Temp</div>
              <div className="mt-1 text-base font-extrabold text-[#21392c]">{cur.temperature_c ?? '—'}°C</div>
            </div>
            <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3">
              <div className="flex items-center gap-1 text-[11px] text-slate-500"><Droplets className="h-3.5 w-3.5 text-[#21875b]" /> Humidity</div>
              <div className="mt-1 text-base font-extrabold text-[#21392c]">{cur.humidity_pct ?? '—'}%</div>
            </div>
            <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3">
              <div className="flex items-center gap-1 text-[11px] text-slate-500"><CloudRain className="h-3.5 w-3.5 text-[#21875b]" /> Rain Prob</div>
              <div className="mt-1 text-base font-extrabold text-[#21392c]">{cur.rain_probability_pct ?? 0}%</div>
            </div>
            <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3">
              <div className="flex items-center gap-1 text-[11px] text-slate-500"><Wind className="h-3.5 w-3.5 text-[#21875b]" /> Wind</div>
              <div className="mt-1 text-base font-extrabold text-[#21392c]">{cur.wind_speed_kmh ?? '—'} km/h</div>
            </div>
          </div>
          <p className="text-xs text-slate-600">
            <strong>{cur.condition}:</strong> {data.evaluation?.headline}
          </p>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-4 text-xs text-slate-600">
          {err || 'Fetching live Open-Meteo weather data…'}
        </p>
      )}
    </div>
  );
}
