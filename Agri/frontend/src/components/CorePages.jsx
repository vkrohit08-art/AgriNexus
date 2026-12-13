import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Info,
  MessageCircle,
  Send,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { agriApi } from '../services/api';
import HeroSection from './nexus/HeroSection';
import StatisticsCards from './nexus/StatisticsCards';
import SupplyDemandStatus from './nexus/SupplyDemandStatus';
import KarnatakaMarketMap from './nexus/KarnatakaMarketMap';
import MarketPriceChart from './nexus/MarketPriceChart';
import SmartRecommendation from './nexus/SmartRecommendation';
import AlertPanel from './nexus/AlertPanel';
import AIProcessingPanel from './nexus/AIProcessingPanel';
import WeatherWidget from './nexus/WeatherWidget';
import { useTranslation } from '../i18n';

export function SectionCard({ title, subtitle, badge, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-navy-900 sm:text-lg">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {badge && (
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800 border border-sky-200">
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

export function StatusPill({ status }) {
  const s = (status || '').toUpperCase();
  let cls = 'bg-sky-50 text-sky-700 border-sky-200';
  if (s.includes('SURPLUS') || s.includes('HIGH RELIABILITY') || s.includes('LOW RISK') || s === 'HIGH') {
    cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (s.includes('MEDIUM') || s.includes('BALANCED')) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
  } else if (s.includes('SHORTAGE') || s.includes('HIGH RISK') || s.includes('LOW RELIABILITY') || s === 'LOW') {
    cls = 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}

// 1. OVERVIEW DASHBOARD (AGRI NEXUS)
export function OverviewPage({ commodity, market, metadata, crops = [], markets = [], onMarketChange, onNavigate }) {
  const [forecast, setForecast] = useState(null);
  const [supplyDemand, setSupplyDemand] = useState(null);
  const [alerts, setAlerts] = useState(null);
  const [decision, setDecision] = useState(null);
  const [mlMetrics, setMlMetrics] = useState(null);
  const [mapFilter, setMapFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      agriApi.forecast(commodity, market, 7, 45),
      agriApi.supplyDemand(commodity),
      agriApi.saturationAlerts(commodity),
      agriApi
        .sellStoreTransport({ commodity, current_market: market, quantity_quintals: 50 })
        .catch(() => null),
      agriApi.mlMetrics().catch(() => null),
    ])
      .then(([fc, sd, al, dec, mlm]) => {
        if (!active) return;
        setForecast(fc);
        setSupplyDemand(sd);
        setAlerts(al);
        setDecision(dec);
        setMlMetrics(mlm);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [commodity, market]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-950/50 p-5 text-sm text-rose-200">
        Backend Error: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <HeroSection
        crops={crops}
        commodity={commodity}
        market={market}
        forecast={forecast}
        supplyDemand={supplyDemand}
        onExploreDashboard={() => {
          document.getElementById('nexus-stats')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onViewAnalytics={() => onNavigate('supply-demand')}
      />

      {supplyDemand?.data_disclaimer && (
        <div className="nexus-glass flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs text-cyan-200">
          <Info className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            <strong className="text-white">Provenance Notice:</strong> {supplyDemand.data_disclaimer}
          </span>
        </div>
      )}

      <div id="nexus-stats">
        <StatisticsCards
          commodity={commodity}
          market={market}
          forecast={forecast}
          supplyDemand={supplyDemand}
          metadata={metadata}
        />
      </div>

      <SupplyDemandStatus
        supplyDemand={supplyDemand}
        activeFilter={mapFilter}
        onFilterChange={setMapFilter}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <KarnatakaMarketMap
            commodity={commodity}
            marketsMeta={metadata?.markets || []}
            supplyDemandMarkets={supplyDemand?.markets || []}
            statusFilter={mapFilter}
            onFilterChange={setMapFilter}
          />
        </div>
        <div className="xl:col-span-5">
          <MarketPriceChart
            market={market}
            availableCrops={crops}
            selectedCrop={commodity}
          />
        </div>
      </div>

      <SmartRecommendation
        commodity={commodity}
        market={market}
        markets={metadata?.markets?.length ? metadata.markets : markets}
        onMarketChange={onMarketChange}
        decision={decision}
        onViewDetailed={() => onNavigate('smart-sell')}
      />
    </div>
  );
}

export function BuyersPage({ commodity, market, crops = [], onCommodityChange = () => {} }) {
  const companyDirectory = [
    { name: 'Brigade Enterprises Ltd', type: 'Real-estate developer', url: 'https://www.brigadegroup.com/contact-us', hint: 'Land proposals are listed on its official contact page.' },
    { name: 'Prestige Estates Projects Ltd', type: 'Real-estate developer', url: 'https://www.prestigeltd.in/', hint: 'Open the official company site to find current enquiries.' },
    { name: 'SOBHA Limited', type: 'Real-estate developer', url: 'https://www.sobha.com/contact-us/', hint: 'Official contact page; confirm the right department before sending.' },
    { name: 'Puravankara Limited', type: 'Real-estate developer', url: 'https://www.puravankara.com/contact', hint: 'Official contact page; confirm the right department before sending.' },
    { name: 'Godrej Properties Ltd', type: 'Real-estate developer', url: 'https://www.godrejproperties.com/reach-us', hint: 'Official page includes land proposal enquiries.' },
  ];
  const clientIdKey = 'agri-nexus-buyer-client-v1';
  const [clientId] = useState(() => {
    let saved = localStorage.getItem(clientIdKey);
    if (!saved) {
      saved = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(clientIdKey, saved);
    }
    return saved;
  });
  const [opportunities, setOpportunities] = useState([]);
  const [dataNotice, setDataNotice] = useState('');
  const [orders, setOrders] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [offers, setOffers] = useState([]);
  const [offerTarget, setOfferTarget] = useState('');
  const [offerDraft, setOfferDraft] = useState({ farmer_name: '', farmer_phone: '', quantity_available_quintals: '', note: '', sms_consent: false });
  const [selectedOfferId, setSelectedOfferId] = useState('');
  const [conversation, setConversation] = useState([]);
  const [messageDraft, setMessageDraft] = useState('');
  const [form, setForm] = useState({ company_name: '', buyer_phone: '', request_type: 'crop_purchase', quantity_quintals: 10, expected_price: '', required_by: 'Immediately', note: '', sms_consent: false });
  const [smsGateway, setSmsGateway] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    agriApi.buyerOpportunities(commodity).then((result) => {
      if (!active) return;
      setOpportunities(result.markets || []);
      setDataNotice(result.data_notice || '');
    }).catch((err) => active && setError(err.message));
    agriApi.buyerOrders(clientId).then((result) => active && setOrders(result.orders || [])).catch(() => {});
    agriApi.buyerSmsStatus().then((status) => active && setSmsGateway(status)).catch(() => {});
    const refreshMarketplace = () => {
      agriApi.buyerRequirements(commodity, clientId).then((result) => active && setRequirements(result.requirements || [])).catch((err) => active && setError(err.message));
      agriApi.buyerOffers(clientId).then((result) => active && setOffers(result.offers || [])).catch(() => {});
    };
    refreshMarketplace();
    const poll = window.setInterval(refreshMarketplace, 15000);
    return () => { active = false; window.clearInterval(poll); };
  }, [commodity, clientId]);

  useEffect(() => {
    if (!selectedOfferId) { setConversation([]); return undefined; }
    let active = true;
    const refreshConversation = () => agriApi.buyerMessages(selectedOfferId, clientId)
      .then((result) => active && setConversation(result.messages || []))
      .catch((err) => active && setError(err.message));
    refreshConversation();
    const poll = window.setInterval(refreshConversation, 4000);
    return () => { active = false; window.clearInterval(poll); };
  }, [selectedOfferId, clientId]);

  const smsText = (order) => {
    if (order.sms_status === 'accepted') return 'SMS SENT (Gateway Accepted)';
    if (order.sms_status === 'failed') return `SMS FAILED${order.sms_detail ? `: ${order.sms_detail}` : ''}`;
    return 'SMS NOT SENT: Gateway credentials not configured';
  };

  const placeRequest = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await agriApi.createBuyerOrder({
        ...form,
        client_id: clientId,
        commodity,
        market,
        quantity_quintals: form.request_type === 'crop_purchase' ? Number(form.quantity_quintals) : null,
        expected_price: form.request_type === 'crop_purchase' && form.expected_price !== '' ? Number(form.expected_price) : null,
      });
      setOrders((current) => [result.order, ...current.filter((item) => item.id !== result.order.id)]);
      setMessage(`Request ${result.order.id} saved (${result.order.status}). ${smsText(result.order)}.`);
      setForm((current) => ({ ...current, buyer_phone: '', expected_price: '', note: '', sms_consent: false }));
      agriApi.buyerRequirements(commodity, clientId).then((board) => setRequirements(board.requirements || [])).catch(() => {});
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const cancelRequest = async (orderId) => {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await agriApi.cancelBuyerOrder(orderId, clientId);
      setOrders((current) => current.map((item) => item.id === orderId ? result.order : item));
      setMessage(`Request ${orderId} cancelled. ${smsText(result.order)}.`);
      agriApi.buyerRequirements(commodity, clientId).then((board) => setRequirements(board.requirements || [])).catch(() => {});
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const sendCropOffer = async (event, requirement) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const result = await agriApi.createBuyerOffer(requirement.id, {
        ...offerDraft,
        client_id: clientId,
        quantity_available_quintals: Number(offerDraft.quantity_available_quintals),
      });
      setMessage(result.sms_status === 'accepted'
        ? `Your ${requirement.commodity} offer was submitted. SMS sent to buyer.`
        : `Your offer was posted. SMS status: ${result.sms_status.replace(/_/g, ' ')}.`);
      setOfferTarget('');
      setOfferDraft({ farmer_name: '', farmer_phone: '', quantity_available_quintals: '', note: '', sms_consent: false });
      const latest = await agriApi.buyerOffers(clientId); setOffers(latest.offers || []);
      const board = await agriApi.buyerRequirements(commodity, clientId); setRequirements(board.requirements || []);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const sendConversationMessage = async (event) => {
    event.preventDefault();
    if (!selectedOfferId || !messageDraft.trim()) return;
    setBusy(true); setError('');
    try {
      await agriApi.sendBuyerMessage(selectedOfferId, { client_id: clientId, text: messageDraft.trim() });
      setMessageDraft('');
      const latest = await agriApi.buyerMessages(selectedOfferId, clientId); setConversation(latest.messages || []);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <p className="text-sm font-semibold text-emerald-700">{commodity} · {market}</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#21392c]">Buyer &amp; company directory</h1>
        <p className="mt-1 text-sm text-slate-600">Compare crop-market opportunities, browse public real-estate company contacts, and send a request with transactional SMS notification.</p>
      </div>

      {(error || message) && <div role="status" className={`rounded-xl border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}>{error || message}</div>}

      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h2 className="text-lg font-extrabold text-[#21392c]">Market rates by crop</h2><p className="mt-1 text-xs text-slate-600">Choose a crop to compare mandi rates. These are market records, not named buyer companies.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="buyer-crop-select" className="text-sm font-semibold text-slate-700">Choose crop</label>
            <select id="buyer-crop-select" value={commodity} onChange={(event) => onCommodityChange(event.target.value)} className="min-w-40 rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2 text-sm font-semibold text-[#26382d] outline-none focus:border-emerald-600">
              {(crops.length ? crops : [commodity]).map((crop) => <option key={crop} value={crop}>{crop}</option>)}
            </select>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">SIMULATED DATA</span>
          </div>
        </div>
        {dataNotice && <p className="mt-3 rounded-lg bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900">{dataNotice}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((item) => (
            <article key={item.market} className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-4">
              <div className="flex items-start justify-between gap-2"><div><h3 className="font-bold text-[#25392d]">{item.market_name}</h3><p className="text-xs text-slate-500">{item.district}</p></div><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-amber-700">{item.data_status?.replace(/_/g, ' ')}</span></div>
              <p className="mt-3 text-sm text-slate-700">{commodity} modal price: <strong>₹{item.modal_price_rs_per_quintal?.toLocaleString('en-IN') ?? '—'}/qtl</strong></p>
              <p className="mt-1 text-xs text-slate-500">Arrivals: {item.arrival_tonnes?.toLocaleString('en-IN') ?? '—'} tonnes · Record date: {item.latest_date}</p>
              <button type="button" onClick={() => setForm((current) => ({ ...current, request_type: 'crop_purchase', company_name: `${item.market} market buyer` }))} className="mt-3 rounded-lg border border-[#cfe1c7] bg-white px-3 py-1.5 text-xs font-bold text-[#28734e] hover:bg-[#f0f8eb]">Use as crop-market lead</button>
            </article>
          ))}
          {!opportunities.length && <p className="text-sm text-slate-500">No dataset market records are available for this crop.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="text-lg font-extrabold text-[#21392c]">Real-estate company directory</h2><p className="mt-1 text-xs text-slate-600">Public company websites. These firms are not confirmed crop buyers; verify interest and the right contact before sending a request.</p></div><span className="rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold text-sky-800">Official contact links</span></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {companyDirectory.map((company) => (
            <article key={company.name} className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-4">
              <h3 className="font-bold text-[#25392d]">{company.name}</h3><p className="mt-1 text-xs text-emerald-800">{company.type}</p><p className="mt-2 min-h-9 text-xs leading-relaxed text-slate-600">{company.hint}</p>
              <div className="mt-3 flex flex-wrap gap-2"><a href={company.url} target="_blank" rel="noreferrer" className="rounded-lg border border-[#cfe1c7] bg-white px-3 py-1.5 text-xs font-bold text-[#28734e]">Official contact page ↗</a><button type="button" onClick={() => setForm((current) => ({ ...current, company_name: company.name, request_type: 'real_estate_enquiry' }))} className="rounded-lg bg-[#21875b] px-3 py-1.5 text-xs font-bold text-white">Choose company</button></div>
            </article>
          ))}
        </div>
      </section>

      <form onSubmit={placeRequest} className="space-y-4 rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#21392c]">Send a buyer request</h2>
            <p className="mt-1 text-xs text-slate-600">Saves the request to the database and sends a transactional SMS to the recipient&apos;s +91 mobile number after consent.</p>
          </div>
          {smsGateway && (
            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${smsGateway.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
              {smsGateway.configured ? `SMS Gateway: ${smsGateway.provider} Ready` : 'SMS Gateway: Credentials Needed'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-slate-700">Company / buyer name
            <input list="buyer-company-options" required minLength={2} maxLength={120} value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
            <datalist id="buyer-company-options">{companyDirectory.map((company) => <option key={company.name} value={company.name} />)}</datalist>
          </label>
          <label className="text-sm font-semibold text-slate-700">Buyer phone number
            <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit number or +91..." value={form.buyer_phone} onChange={(e) => setForm({ ...form, buyer_phone: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
          </label>
          <label className="text-sm font-semibold text-slate-700">Request type
            <select value={form.request_type} onChange={(e) => setForm({ ...form, request_type: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600"><option value="crop_purchase">Crop purchase enquiry</option><option value="real_estate_enquiry">Real-estate / land enquiry</option></select>
          </label>
          {form.request_type === 'crop_purchase' ? (
            <label className="text-sm font-semibold text-slate-700">Quantity (quintals)
              <input required type="number" min="0.1" step="0.1" value={form.quantity_quintals} onChange={(e) => setForm({ ...form, quantity_quintals: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
            </label>
          ) : (
            <label className="text-sm font-semibold text-slate-700">Property / land details
              <input maxLength={240} placeholder="District, land size, or enquiry" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
            </label>
          )}
        </div>
        {form.request_type === 'crop_purchase' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Expected price (₹/quintal, optional)
              <input type="number" min="0" step="0.01" placeholder="e.g. 2400" value={form.expected_price} onChange={(e) => setForm({ ...form, expected_price: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Additional note (optional)
              <input maxLength={240} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#d5e2ce] bg-[#fbfdf9] px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-600" />
            </label>
          </div>
        )}
        <label className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"><input type="checkbox" required checked={form.sms_consent} onChange={(e) => setForm({ ...form, sms_consent: e.target.checked })} className="mt-0.5 accent-emerald-700" />I have permission to send a transactional order/enquiry SMS to this number. If I cancel, a cancellation SMS will also be sent.</label>
        <button disabled={busy} type="submit" className="rounded-xl bg-[#21875b] px-5 py-2.5 font-bold text-white transition hover:bg-[#176d49] disabled:opacity-60">{busy ? 'Sending request…' : 'Send request & SMS'}</button>
      </form>

      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-[#21392c]">My requests <span className="text-sm font-semibold text-slate-500">({orders.length})</span></h2>
        {!orders.length ? <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-5 text-sm text-slate-600">No buyer requests sent yet.</p> : <div className="grid gap-3 md:grid-cols-2">{orders.map((order) => (
          <article key={order.id} className="rounded-xl border border-[#e1eadb] bg-[#f8fbf5] p-4">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-[#25392d]">{order.company_name}</h3><p className="mt-1 text-xs text-slate-600">{order.request_type === 'crop_purchase' ? `${order.commodity} · ${order.quantity_quintals} qtl · ${order.market}` : 'Real-estate / land enquiry'}</p><p className="mt-2 text-xs text-slate-500">Ref: {order.id} · Request: <strong>{order.status}</strong></p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${order.sms_status === 'accepted' ? 'bg-emerald-100 text-emerald-800' : order.sms_status === 'failed' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'}`}>{smsText(order)}</span></div>
            {order.status !== 'CANCELLED' && <button disabled={busy} type="button" onClick={() => cancelRequest(order.id)} className="mt-3 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">Cancel request &amp; send SMS</button>}
          </article>
        ))}</div>}
      </section>
    </div>
  );
}

// 2. DATA MANAGEMENT (DATA SOURCE REGISTER)
export function DataManagementPage() {
  const [quality, setQuality] = useState(null);

  useEffect(() => {
    agriApi.dataQuality().then(setQuality).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <SectionCard title="Data Source Register & Recommended Official Sources" subtitle="Provenance & validation plan">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-navy-900">
              <tr>
                <th className="p-2.5">Component</th>
                <th className="p-2.5">Recommended Source</th>
                <th className="p-2.5">Action</th>
                <th className="p-2.5">Quality Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(quality?.sources || []).map((s, idx) => (
                <tr key={idx}>
                  <td className="p-2.5 font-semibold text-navy-900">{s.data_component}</td>
                  <td className="p-2.5">{s.recommended_source}</td>
                  <td className="p-2.5">{s.action}</td>
                  <td className="p-2.5 text-slate-600">{s.data_quality_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

// 3. PRICE FORECASTING
export function PriceForecastingPage({ commodity, market, crops = [], markets = [], onCommodityChange, onMarketChange }) {
  const { t } = useTranslation();
  const [horizon, setHorizon] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    agriApi
      .forecast(commodity, market, horizon, 90)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [commodity, market, horizon]);

  const selectors = (
    <div className="mb-4 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="block text-xs">
        <span className="font-semibold text-navy-900">{t('Choose your district / market')}</span>
        <select aria-label="Choose district for crop price forecast" value={market} onChange={(event) => onMarketChange?.(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-emerald-600 focus:outline-none">
          {markets.map((item) => {
            const value = typeof item === 'string' ? item : item.market;
            const label = typeof item === 'string' ? item : (item.district || item.market);
            return <option key={value} value={value}>{label}</option>;
          })}
        </select>
      </label>
      <label className="block text-xs">
        <span className="font-semibold text-navy-900">{t('Choose crop')}</span>
        <select aria-label="Choose crop for price forecast" value={commodity} onChange={(event) => onCommodityChange?.(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-emerald-600 focus:outline-none">
          {crops.map((item) => {
            const value = typeof item === 'string' ? item : item.commodity;
            return <option key={value} value={value}>{value}</option>;
          })}
        </select>
      </label>
    </div>
  );

  if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-5">{selectors}<div className="p-3 text-sm text-slate-500">{t('Training chronological ML model & evaluating baseline...')}</div></div>;
  if (error) return <div className="rounded-xl border border-slate-200 bg-white p-5">{selectors}<div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</div></div>;

  const combined = [
    ...(data.historical || []).map((h) => ({
      date: h.date.slice(5),
      historical: h.modal_price,
      forecast: null,
      range: null,
    })),
    ...(data.forecast || []).map((f) => ({
      date: f.date.slice(5),
      historical: null,
      forecast: f.predicted_price,
      range: [f.lower_estimate, f.upper_estimate],
    })),
  ];

  return (
    <div className="space-y-5">
      <SectionCard
        title={`${t('Crop Price Forecasting')} — ${t(commodity)} @ ${market}`}
        subtitle={`${data.model_name} vs ${data.baseline_model}`}
        badge={`Horizon: ${horizon} Days`}
      >
        {selectors}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-navy-900">{t('Forecast Horizon:')}</span>
            {[7, 14, 21].map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  horizon === h ? 'forecast-horizon-active bg-navy-900 text-white' : 'bg-sky-50 text-navy-800 hover:bg-sky-100'
                }`}
              >
                {h} {t('Days')}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span>{t('Model MAE')}: <strong className="text-emerald-700">₹{data.metrics.model_mae}</strong></span>
            <span>{t('Naive MAE')}: <strong className="text-slate-700">₹{data.metrics.naive_mae}</strong></span>
            <StatusPill status={`${t('Reliability')}: ${data.metrics.prediction_reliability}`} />
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={combined}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip />
              <Legend formatter={(value) => t(value)} />
              <Area type="monotone" dataKey="range" name="Estimate Interval" fill="#bbf7d0" stroke="none" fillOpacity={0.45} />
              <Line type="monotone" dataKey="historical" name="Historical (Observed/Sim)" stroke="#0a192f" strokeWidth={2.2} dot={false} />
              <Line type="monotone" dataKey="forecast" name="Modeled Future Forecast" stroke="#16a34a" strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>{t('Uncertainty Note:')}</strong> {t(data.uncertainty_note)}
        </div>
      </SectionCard>
    </div>
  );
}

const MARKET_PIE_COLORS = [
  '#0a192f', // Deep Navy
  '#16a34a', // Emerald Green
  '#0284c7', // Ocean Blue
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#0d9488', // Teal
  '#dc2626', // Crimson
  '#2563eb', // Royal Blue
  '#65a30d', // Lime Green
  '#db2777', // Rose
];

function MarketPieTooltip({ active, payload, totalValue, metricLabel }) {
  if (!active || !payload || !payload.length) return null;
  const m = payload[0]?.payload;
  if (!m) return null;

  const val = Number(payload[0]?.value ?? 0);
  const sharePct = totalValue > 0 ? ((val / totalValue) * 100).toFixed(1) : '0.0';
  const fmt = (n, suffix = '') => (n === null || n === undefined || Number.isNaN(Number(n)) ? 'N/A' : `${n}${suffix}`);

  return (
    <div className="min-w-[240px] rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-900 shadow-xl">
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <div className="text-sm font-bold text-navy-900">{m.market}</div>
          <div className="text-[11px] text-slate-500">
            {metricLabel} Share: <strong className="text-navy-800">{sharePct}%</strong>
          </div>
        </div>
        <StatusPill status={m.status || 'N/A'} />
      </div>
      <dl className="space-y-1">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">7d Avg Arrivals:</dt>
          <dd className="font-semibold text-navy-900">{fmt(m.avg_7d_arrival_tonnes, ' t/day')}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Est. Daily Demand:</dt>
          <dd className="font-semibold text-navy-900">{fmt(m.daily_demand_tonnes, ' t/day')}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Current Price:</dt>
          <dd className="font-semibold text-navy-900">
            {m.latest_price != null ? `₹${Number(m.latest_price).toLocaleString()}/qtl` : 'N/A'}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">7d Forecast:</dt>
          <dd className="font-semibold text-emerald-700">
            {m.predicted_7d_price != null
              ? `₹${Number(m.predicted_7d_price).toLocaleString()}/qtl (${m.price_change_pct > 0 ? '+' : ''}${m.price_change_pct ?? 0}%)`
              : 'N/A'}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Supply Gap:</dt>
          <dd className="font-semibold text-navy-900">
            {m.supply_gap_tonnes != null ? `${m.supply_gap_tonnes > 0 ? '+' : ''}${m.supply_gap_tonnes} t/day` : 'N/A'}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Storage Utilization:</dt>
          <dd className="font-semibold text-navy-900">{fmt(m.storage_utilization_pct, '%')}</dd>
        </div>
      </dl>
    </div>
  );
}

// 4. SUPPLY-DEMAND ANALYSIS
export function SupplyDemandPage({ commodity }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMarket, setSelectedMarket] = useState(null);

  useEffect(() => {
    setLoading(true);
    setSelectedMarket(null);
    agriApi.supplyDemand(commodity).then(setData).finally(() => setLoading(false));
  }, [commodity]);

  if (loading) return <div className="p-8 text-sm text-slate-500">Analyzing regional supply-demand balances...</div>;

  const markets = (data?.markets || []).map((m, idx) => ({
    ...m,
    avg_7d_arrival_tonnes: Math.max(0, Number(m.avg_7d_arrival_tonnes ?? 0)),
    daily_demand_tonnes: Math.max(0, Number(m.daily_demand_tonnes ?? 0)),
    color: MARKET_PIE_COLORS[idx % MARKET_PIE_COLORS.length],
  }));

  const totalArrivals = markets.reduce((acc, m) => acc + m.avg_7d_arrival_tonnes, 0);
  const totalDemand = markets.reduce((acc, m) => acc + m.daily_demand_tonnes, 0);
  const activeMarketObj = markets.find((m) => m.market === selectedMarket) || null;

  const handleSliceClick = (entry) => {
    const name = entry?.market || entry?.payload?.market;
    if (!name) return;
    setSelectedMarket((prev) => (prev === name ? null : name));
  };

  const renderSliceLabel = ({ percent }) => {
    if (!percent || percent < 0.05) return '';
    return `${(percent * 100).toFixed(0)}%`;
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title={`Supply-Demand Mismatch Analysis — ${commodity}`}
        subtitle="Interactive market-wise arrivals and estimated daily demand distribution (hover any slice for full market intelligence; click to highlight)"
      >
        <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* CHART 1: MARKET-WISE AVERAGE ARRIVALS */}
          <div className="rounded-xl border border-sky-100 bg-sky-50/45 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Market-Wise Average Arrivals</h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-navy-800 border border-sky-200">
                Total: {totalArrivals.toFixed(1)} t/day
              </span>
            </div>
            <div className="relative h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={markets}
                    dataKey="avg_7d_arrival_tonnes"
                    nameKey="market"
                    cx="50%"
                    cy="46%"
                    innerRadius="50%"
                    outerRadius="76%"
                    paddingAngle={2}
                    label={renderSliceLabel}
                    labelLine={false}
                    onClick={handleSliceClick}
                    className="cursor-pointer focus:outline-none"
                  >
                    {markets.map((m) => {
                      const isSel = selectedMarket === m.market;
                      const dimmed = selectedMarket && !isSel;
                      return (
                        <Cell
                          key={`arr-${m.market}`}
                          fill={m.color}
                          fillOpacity={dimmed ? 0.35 : 0.95}
                          stroke={isSel ? '#0a192f' : '#ffffff'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    content={<MarketPieTooltip totalValue={totalArrivals} metricLabel="Arrivals" />}
                    wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                    allowEscapeViewBox={{ x: true, y: true }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-x-0 top-[42%] flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Arrivals</span>
                <span className="text-sm font-bold text-navy-900">{totalArrivals.toFixed(0)} t/d</span>
              </div>
            </div>
          </div>

          {/* CHART 2: MARKET-WISE ESTIMATED DEMAND */}
          <div className="rounded-xl border border-sky-100 bg-sky-50/45 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Market-Wise Estimated Demand</h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                Total: {totalDemand.toFixed(1)} t/day
              </span>
            </div>
            <div className="relative h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={markets}
                    dataKey="daily_demand_tonnes"
                    nameKey="market"
                    cx="50%"
                    cy="46%"
                    innerRadius="50%"
                    outerRadius="76%"
                    paddingAngle={2}
                    label={renderSliceLabel}
                    labelLine={false}
                    onClick={handleSliceClick}
                    className="cursor-pointer focus:outline-none"
                  >
                    {markets.map((m) => {
                      const isSel = selectedMarket === m.market;
                      const dimmed = selectedMarket && !isSel;
                      return (
                        <Cell
                          key={`dem-${m.market}`}
                          fill={m.color}
                          fillOpacity={dimmed ? 0.35 : 0.95}
                          stroke={isSel ? '#0a192f' : '#ffffff'}
                          strokeWidth={isSel ? 3 : 1.5}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    content={<MarketPieTooltip totalValue={totalDemand} metricLabel="Demand" />}
                    wrapperStyle={{ zIndex: 50, pointerEvents: 'none' }}
                    allowEscapeViewBox={{ x: true, y: true }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-x-0 top-[42%] flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Demand</span>
                <span className="text-sm font-bold text-navy-900">{totalDemand.toFixed(0)} t/d</span>
              </div>
            </div>
          </div>
        </div>

        {activeMarketObj && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-bold text-navy-900">Selected: {activeMarketObj.market}</span>
              <span>Arrivals: <strong>{activeMarketObj.avg_7d_arrival_tonnes} t/day</strong></span>
              <span>Demand: <strong>{activeMarketObj.daily_demand_tonnes} t/day</strong></span>
              <span>Price: <strong>₹{activeMarketObj.latest_price}/qtl</strong></span>
              <span>7d Forecast: <strong className="text-emerald-700">₹{activeMarketObj.predicted_7d_price}/qtl</strong></span>
              <span>Gap: <strong>{activeMarketObj.supply_gap_tonnes > 0 ? `+${activeMarketObj.supply_gap_tonnes}` : activeMarketObj.supply_gap_tonnes} t/day</strong></span>
              <span>Storage: <strong>{activeMarketObj.storage_utilization_pct}%</strong></span>
              <StatusPill status={activeMarketObj.status} />
            </div>
            <button
              onClick={() => setSelectedMarket(null)}
              className="rounded-lg bg-white px-2.5 py-1 font-semibold text-navy-800 border border-sky-200 hover:bg-sky-100"
            >
              Clear Selection
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sky-50 text-navy-900">
              <tr>
                <th className="p-2.5">Market</th>
                <th className="p-2.5">Current Price</th>
                <th className="p-2.5">7d Forecast</th>
                <th className="p-2.5">7d Avg Arrival</th>
                <th className="p-2.5">Est. Demand</th>
                <th className="p-2.5">Supply Gap</th>
                <th className="p-2.5">Storage Util.</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {markets.map((m) => {
                const isSel = selectedMarket === m.market;
                return (
                  <tr
                    key={m.market}
                    onClick={() => setSelectedMarket((prev) => (prev === m.market ? null : m.market))}
                    className={`cursor-pointer transition ${isSel ? 'bg-sky-100/80 font-semibold' : 'hover:bg-slate-50'}`}
                  >
                    <td className="p-2.5 font-semibold text-navy-900 flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                      {m.market}
                    </td>
                    <td className="p-2.5">₹{m.latest_price}</td>
                    <td className="p-2.5">₹{m.predicted_7d_price} ({m.price_change_pct > 0 ? '+' : ''}{m.price_change_pct}%)</td>
                    <td className="p-2.5">{m.avg_7d_arrival_tonnes} t</td>
                    <td className="p-2.5">{m.daily_demand_tonnes} t</td>
                    <td className="p-2.5 font-semibold">{m.supply_gap_tonnes > 0 ? `+${m.supply_gap_tonnes}` : m.supply_gap_tonnes} t</td>
                    <td className="p-2.5">{m.storage_utilization_pct}%</td>
                    <td className="p-2.5"><StatusPill status={m.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
