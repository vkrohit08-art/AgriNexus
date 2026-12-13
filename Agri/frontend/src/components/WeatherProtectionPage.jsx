import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  CloudRain,
  Droplets,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  Upload,
  Wind,
} from 'lucide-react';
import { agriApi } from '../services/api';

const ALERT_STYLES = {
  Green: {
    banner: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    label: 'Green — Normal Weather Conditions',
  },
  Yellow: {
    banner: 'border-amber-300 bg-amber-50 text-amber-950',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    label: 'Yellow — Requires Attention',
  },
  Orange: {
    banner: 'border-orange-300 bg-orange-50 text-orange-950',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    label: 'Orange — High Risk of Crop Damage',
  },
  Red: {
    banner: 'border-rose-300 bg-rose-50 text-rose-950',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    label: 'Red — Severe Weather / Immediate Action',
  },
};

const RISK_STATUS_BADGE = {
  Safe: 'bg-emerald-100 text-emerald-800',
  'Weather Warning': 'bg-amber-100 text-amber-900',
  'High Risk': 'bg-orange-100 text-orange-900',
  'Damage Reported': 'bg-rose-100 text-rose-800',
  Resolved: 'bg-sky-100 text-sky-800',
};

export default function WeatherProtectionPage({
  crops = [],
  markets = [],
  commodity = 'Onion',
  market = 'Hubballi',
}) {
  const [farmLocation, setFarmLocation] = useState(market || 'Hubballi');
  const [selectedCrop, setSelectedCrop] = useState(commodity || 'Onion');
  const [customLat, setCustomLat] = useState('');
  const [customLng, setCustomLng] = useState('');

  const [dashboard, setDashboard] = useState(null);
  const [agreements, setAgreements] = useState([]);
  const [farmerNotifs, setFarmerNotifs] = useState([]);
  const [buyerNotifs, setBuyerNotifs] = useState([]);
  const [damageReports, setDamageReports] = useState([]);
  const [notifRole, setNotifRole] = useState('farmer');

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [agForm, setAgForm] = useState({
    farmer_name: '',
    farmer_phone: '',
    farmer_email: '',
    buyer_name: '',
    buyer_phone: '',
    buyer_email: '',
    commodity: commodity || 'Onion',
    quantity_quintals: '50',
    agreed_price: '2400',
    farm_location: market || 'Hubballi',
    agreement_date: today,
    collection_date: nextWeek,
  });

  const [dmgForm, setDmgForm] = useState({
    agreement_id: '',
    farmer_name: '',
    disaster_type: 'Heavy Rainfall',
    damage_percentage: '25',
    description: '',
    photo: null,
  });

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, agRes, fNotif, bNotif, dmgRes] = await Promise.all([
        agriApi.weatherDashboard(farmLocation, selectedCrop, customLat, customLng),
        agriApi.weatherAgreements(),
        agriApi.weatherNotifications('farmer'),
        agriApi.weatherNotifications('buyer'),
        agriApi.damageReports(),
      ]);
      setDashboard(dashRes);
      const agList = agRes.agreements || [];
      setAgreements(agList);
      if (agList.length && !dmgForm.agreement_id) {
        setDmgForm((prev) => ({
          ...prev,
          agreement_id: agList[0].id,
          farmer_name: agList[0].farmer_name,
        }));
      }
      setFarmerNotifs(fNotif.notifications || []);
      setBuyerNotifs(bNotif.notifications || []);
      setDamageReports(dmgRes.damage_reports || []);
    } catch (err) {
      setError(err.message || 'Unable to load weather monitoring data.');
    } finally {
      setLoading(false);
    }
  }, [farmLocation, selectedCrop, customLat, customLng]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  const handleCreateAgreement = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await agriApi.createWeatherAgreement({
        ...agForm,
        quantity_quintals: Number(agForm.quantity_quintals),
        agreed_price: agForm.agreed_price !== '' ? Number(agForm.agreed_price) : null,
        farm_lat: customLat !== '' ? Number(customLat) : null,
        farm_lng: customLng !== '' ? Number(customLng) : null,
      });
      setMessage(
        `Agreement ${res.agreement.id} registered for weather monitoring (${res.agreement.weather_risk_status}).`
      );
      setAgForm((prev) => ({
        ...prev,
        farmer_name: '',
        farmer_phone: '',
        farmer_email: '',
        buyer_name: '',
        buyer_phone: '',
        buyer_email: '',
      }));
      await loadWeather();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRunChecks = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await agriApi.checkWeatherAgreements();
      setMessage(`Weather check completed for ${res.checked} active agreement(s).`);
      await loadWeather();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async (agreementId) => {
    setBusy(true);
    setError('');
    try {
      await agriApi.resolveWeatherAgreement(agreementId);
      setMessage(`Agreement ${agreementId} marked as Resolved.`);
      await loadWeather();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitDamage = async (event) => {
    event.preventDefault();
    if (!dmgForm.agreement_id) {
      setError('Select an affected agreement first.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('agreement_id', dmgForm.agreement_id);
      fd.append('farmer_name', dmgForm.farmer_name);
      fd.append('disaster_type', dmgForm.disaster_type);
      fd.append('damage_percentage', dmgForm.damage_percentage);
      fd.append('description', dmgForm.description);
      if (dmgForm.photo) {
        fd.append('photo', dmgForm.photo);
      }
      const res = await agriApi.submitDamageReport(fd);
      setMessage(`Crop damage report ${res.damage_report.id} submitted. Buyer has been notified.`);
      setDmgForm((prev) => ({ ...prev, damage_percentage: '25', description: '', photo: null }));
      await loadWeather();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const weather = dashboard?.weather;
  const current = weather?.current || {};
  const forecast = weather?.forecast_7_days || [];
  const evaluation = dashboard?.evaluation || { alert_level: 'Green', risks: [], recommendations: [] };
  const alertStyle = ALERT_STYLES[evaluation.alert_level] || ALERT_STYLES.Green;
  const activeNotifs = notifRole === 'farmer' ? farmerNotifs : buyerNotifs;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-emerald-700">Real-Time Weather &amp; Agreement Protection</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#21392c]">Weather &amp; Crop Protection</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live weather monitoring, 7-day forecasts, agreement risk tracking, and crop damage reporting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunChecks}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#21875b] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#176d49] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            Check All Agreements
          </button>
          <button
            type="button"
            onClick={loadWeather}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#cfe1c7] bg-white px-4 py-2 text-xs font-bold text-[#28734e] shadow-sm hover:bg-[#f0f8eb] disabled:opacity-60"
          >
            Refresh Weather
          </button>
        </div>
      </div>

      {(error || message) && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-sm ${
            error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {error || message}
        </div>
      )}

      {/* 1. FARMER WEATHER DASHBOARD & SMART ALERTS */}
      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[#e8f0e2] pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#21392c]">Farmer Weather Dashboard</h2>
            <p className="mt-1 text-xs text-slate-600">
              Live Open-Meteo data for {weather?.location_name || farmLocation} ({weather?.latitude ?? '—'}, {weather?.longitude ?? '—'})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Farm Location
              <select
                value={farmLocation}
                onChange={(e) => {
                  setFarmLocation(e.target.value);
                  setCustomLat('');
                  setCustomLng('');
                }}
                className="ml-2 rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-2.5 py-1.5 text-xs font-bold text-[#25392d]"
              >
                {(markets.length ? markets : ['Hubballi', 'Bengaluru', 'Belagavi']).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Crop
              <select
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="ml-2 rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-2.5 py-1.5 text-xs font-bold text-[#25392d]"
              >
                {(crops.length ? crops : ['Onion', 'Tomato', 'Rice', 'Wheat']).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <input
              type="number"
              step="0.0001"
              placeholder="Custom Lat"
              value={customLat}
              onChange={(e) => setCustomLat(e.target.value)}
              className="w-24 rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-2 py-1.5 text-xs"
            />
            <input
              type="number"
              step="0.0001"
              placeholder="Custom Lng"
              value={customLng}
              onChange={(e) => setCustomLng(e.target.value)}
              className="w-24 rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-2 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Smart Weather Alert Banner */}
        <div className={`mb-4 rounded-xl border p-4 ${alertStyle.banner}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold">
              <AlertTriangle className="h-5 w-5" />
              <span>{alertStyle.label}</span>
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${alertStyle.badge}`}>
              Status: {evaluation.transaction_status || 'Safe'}
            </span>
          </div>
          <p className="mt-1.5 text-sm">{evaluation.headline}</p>
          {evaluation.recommendations?.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              {evaluation.recommendations.map((rec, idx) => (
                <li key={idx}>{rec}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Current Metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><Thermometer className="h-4 w-4 text-[#21875b]" /> Temperature</div>
            <div className="mt-1 text-xl font-extrabold text-[#21392c]">{current.temperature_c ?? '—'}°C</div>
          </div>
          <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><CloudRain className="h-4 w-4 text-[#21875b]" /> Condition</div>
            <div className="mt-1 text-sm font-extrabold text-[#21392c]">{current.condition || '—'}</div>
          </div>
          <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><Droplets className="h-4 w-4 text-[#21875b]" /> Humidity</div>
            <div className="mt-1 text-xl font-extrabold text-[#21392c]">{current.humidity_pct ?? '—'}%</div>
          </div>
          <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><CloudRain className="h-4 w-4 text-[#21875b]" /> Rain Prob</div>
            <div className="mt-1 text-xl font-extrabold text-[#21392c]">{current.rain_probability_pct ?? 0}%</div>
          </div>
          <div className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500"><Wind className="h-4 w-4 text-[#21875b]" /> Wind Speed</div>
            <div className="mt-1 text-xl font-extrabold text-[#21392c]">{current.wind_speed_kmh ?? '—'} km/h</div>
          </div>
        </div>

        {/* 7-Day Forecast */}
        <h3 className="mt-5 mb-2.5 text-sm font-extrabold text-[#21392c]">Next 7 Days Forecast</h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {forecast.map((day) => (
            <div key={day.date} className="rounded-xl border border-[#e1eadb] bg-[#fbfdf9] p-3 text-xs">
              <div className="font-bold text-[#25392d]">{day.date}</div>
              <div className="mt-1 text-[11px] text-slate-600">{day.condition}</div>
              <div className="mt-2 font-extrabold text-[#21875b]">
                {day.temp_min_c ?? '—'}° / {day.temp_max_c ?? '—'}°C
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Rain: {day.precipitation_mm} mm ({day.rain_probability_pct}%)
              </div>
              <div className="text-[11px] text-slate-500">Wind: {day.wind_speed_max_kmh} km/h</div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. AGREEMENT-BASED WEATHER MONITORING */}
      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="mb-4 border-b border-[#e8f0e2] pb-3">
          <h2 className="text-lg font-extrabold text-[#21392c]">Agreement-Based Weather Monitoring</h2>
          <p className="mt-1 text-xs text-slate-600">
            Register a confirmed farmer-buyer crop agreement to monitor farm weather from agreement date until collection date.
          </p>
        </div>

        <form onSubmit={handleCreateAgreement} className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-[#d9e6d1] bg-[#f8fbf5] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-slate-700">
            Farmer Name
            <input required value={agForm.farmer_name} onChange={(e) => setAgForm({ ...agForm, farmer_name: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Farmer Mobile (+91)
            <input required placeholder="9876543210" value={agForm.farmer_phone} onChange={(e) => setAgForm({ ...agForm, farmer_phone: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Buyer / Company Name
            <input required value={agForm.buyer_name} onChange={(e) => setAgForm({ ...agForm, buyer_name: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Buyer Email (optional)
            <input type="email" value={agForm.buyer_email} onChange={(e) => setAgForm({ ...agForm, buyer_email: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Crop
            <select value={agForm.commodity} onChange={(e) => setAgForm({ ...agForm, commodity: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm">
              {(crops.length ? crops : ['Onion', 'Tomato', 'Rice', 'Wheat']).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Quantity (quintals)
            <input required type="number" min="0.1" step="0.1" value={agForm.quantity_quintals} onChange={(e) => setAgForm({ ...agForm, quantity_quintals: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-semibold text-slate-700">
            Farm Location
            <select value={agForm.farm_location} onChange={(e) => setAgForm({ ...agForm, farm_location: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm">
              {(markets.length ? markets : ['Hubballi', 'Bengaluru', 'Belagavi']).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Agreement Date
              <input required type="date" value={agForm.agreement_date} onChange={(e) => setAgForm({ ...agForm, agreement_date: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-2 py-2 text-xs" />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Collection Date
              <input required type="date" value={agForm.collection_date} onChange={(e) => setAgForm({ ...agForm, collection_date: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-2 py-2 text-xs" />
            </label>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <button disabled={busy} type="submit" className="rounded-xl bg-[#21875b] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#176d49] disabled:opacity-60">
              Register Agreement for Weather Monitoring
            </button>
          </div>
        </form>

        {!agreements.length ? (
          <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-5 text-center text-sm text-slate-600">
            No crop agreements registered for weather monitoring yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#dce8d4] bg-[#f4f8ee] text-[#21392c]">
                  <th className="p-3 font-bold">Agreement ID</th>
                  <th className="p-3 font-bold">Farmer &amp; Buyer</th>
                  <th className="p-3 font-bold">Crop &amp; Qty</th>
                  <th className="p-3 font-bold">Region</th>
                  <th className="p-3 font-bold">Collection Date</th>
                  <th className="p-3 font-bold">Weather Risk Status</th>
                  <th className="p-3 font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebf2e5]">
                {agreements.map((ag) => (
                  <tr key={ag.id} className="hover:bg-[#f8fbf5]">
                    <td className="p-3 font-bold text-[#25392d]">{ag.id}</td>
                    <td className="p-3 text-slate-700">{ag.farmer_name} → {ag.buyer_name}</td>
                    <td className="p-3 text-slate-700">{ag.commodity} · {ag.quantity_quintals} qtl</td>
                    <td className="p-3 text-slate-700"><MapPin className="mr-1 inline h-3 w-3 text-[#21875b]" />{ag.farm_location}</td>
                    <td className="p-3 text-slate-600">{ag.collection_date}</td>
                    <td className="p-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${RISK_STATUS_BADGE[ag.weather_risk_status] || RISK_STATUS_BADGE.Safe}`}>
                        {ag.weather_risk_status}
                      </span>
                    </td>
                    <td className="p-3">
                      {ag.weather_risk_status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() => handleResolve(ag.id)}
                          className="rounded-lg border border-[#cfe1c7] bg-white px-2.5 py-1 text-[11px] font-bold text-[#28734e] hover:bg-[#f0f8eb]"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. FARMER & BUYER NOTIFICATION FEED + CROP DAMAGE REPORTING */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Notifications (Farmer & Buyer Dashboard Integration) */}
        <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8f0e2] pb-3">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#21875b]" />
              <h2 className="text-lg font-extrabold text-[#21392c]">Weather &amp; Risk Notifications</h2>
            </div>
            <div className="flex rounded-lg border border-[#d5e2ce] bg-[#f8fbf5] p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setNotifRole('farmer')}
                className={`rounded-md px-3 py-1 ${notifRole === 'farmer' ? 'bg-[#21875b] text-white' : 'text-slate-600'}`}
              >
                Farmer View ({farmerNotifs.length})
              </button>
              <button
                type="button"
                onClick={() => setNotifRole('buyer')}
                className={`rounded-md px-3 py-1 ${notifRole === 'buyer' ? 'bg-[#21875b] text-white' : 'text-slate-600'}`}
              >
                Buyer View ({buyerNotifs.length})
              </button>
            </div>
          </div>

          {!activeNotifs.length ? (
            <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-5 text-center text-xs text-slate-600">
              No {notifRole} weather or damage notifications right now.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {activeNotifs.map((n) => (
                <div key={n.id} className={`rounded-xl border p-3 text-xs ${n.is_read ? 'border-[#e1eadb] bg-[#fbfdf9]' : 'border-amber-300 bg-amber-50/70'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <strong className="text-[#21392c]">{n.title}</strong>
                    <span className="text-[10px] font-bold text-slate-500">{n.alert_level}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{n.message}</p>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => agriApi.markWeatherNotificationRead(n.id).then(loadWeather)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#21875b]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Report Crop Damage */}
        <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 border-b border-[#e8f0e2] pb-3">
            <ShieldAlert className="h-5 w-5 text-rose-600" />
            <div>
              <h2 className="text-lg font-extrabold text-[#21392c]">Report Crop Damage</h2>
              <p className="text-xs text-slate-600">Notify the buyer and attach damage photos while preserving the original agreement.</p>
            </div>
          </div>

          <form onSubmit={handleSubmitDamage} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Affected Agreement
                <select
                  required
                  value={dmgForm.agreement_id}
                  onChange={(e) => {
                    const sel = agreements.find((a) => a.id === e.target.value);
                    setDmgForm({ ...dmgForm, agreement_id: e.target.value, farmer_name: sel?.farmer_name || dmgForm.farmer_name });
                  }}
                  className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2 text-xs"
                >
                  <option value="">Select agreement…</option>
                  {agreements.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.id} — {ag.commodity} ({ag.farmer_name} → {ag.buyer_name})
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Natural Disaster Type
                <select
                  value={dmgForm.disaster_type}
                  onChange={(e) => setDmgForm({ ...dmgForm, disaster_type: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2 text-xs"
                >
                  <option value="Heavy Rainfall">Heavy Rainfall</option>
                  <option value="Flood">Flood</option>
                  <option value="Storm / Strong Winds">Storm / Strong Winds</option>
                  <option value="Drought">Drought</option>
                  <option value="Extreme Heat">Extreme Heat</option>
                  <option value="Hailstorm">Hailstorm</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Estimated Damage (%)
                <input
                  required
                  type="number"
                  min="1"
                  max="100"
                  value={dmgForm.damage_percentage}
                  onChange={(e) => setDmgForm({ ...dmgForm, damage_percentage: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2 text-xs"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Damage Photo (optional)
                <div className="mt-1 flex items-center gap-2">
                  <Upload className="h-4 w-4 text-[#21875b]" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setDmgForm({ ...dmgForm, photo: e.target.files?.[0] || null })}
                    className="w-full text-xs text-slate-600"
                  />
                </div>
              </label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">
              Description
              <textarea
                required
                rows={2}
                placeholder="Describe crop condition and impact…"
                value={dmgForm.description}
                onChange={(e) => setDmgForm({ ...dmgForm, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2 text-xs"
              />
            </label>
            <button
              disabled={busy || !agreements.length}
              type="submit"
              className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:opacity-60"
            >
              Submit Crop Damage Report
            </button>
          </form>

          {damageReports.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[#e8f0e2] pt-3">
              <h3 className="text-xs font-extrabold text-[#21392c]">Submitted Damage Reports ({damageReports.length})</h3>
              {damageReports.map((d) => (
                <div key={d.id} className="rounded-lg border border-rose-200 bg-rose-50/60 p-2.5 text-xs">
                  <div className="font-bold text-rose-900">
                    {d.id} · {d.agreement_id} — {d.disaster_type} ({d.damage_percentage}% damage)
                  </div>
                  <p className="mt-0.5 text-slate-700">{d.description}</p>
                  {d.photo_url && (
                    <a href={`${agriApi.baseUrl}${d.photo_url}`} target="_blank" rel="noreferrer" className="mt-1 inline-block font-bold text-[#21875b] underline">
                      View uploaded photo ↗
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
