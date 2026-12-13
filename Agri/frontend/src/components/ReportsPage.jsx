import React, { useCallback, useEffect, useState } from 'react';
import { Download, Plus, RefreshCw } from 'lucide-react';
import { agriApi } from '../services/api';

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatPrice(value) {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

function StatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase();
  let style = 'bg-slate-100 text-slate-700';
  if (normalized === 'AVAILABLE' || normalized === 'CONFIRMED' || normalized === 'COMPLETED' || normalized === 'OFFERED') {
    style = 'bg-emerald-100 text-emerald-800';
  } else if (normalized === 'REQUESTED' || normalized === 'PENDING') {
    style = 'bg-amber-100 text-amber-800';
  } else if (normalized === 'CANCELLED') {
    style = 'bg-rose-100 text-rose-800';
  }
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style}`}>{status || '—'}</span>;
}

export default function ReportsPage({ crops = [], markets = [], commodity = 'Onion', market = 'Hubballi' }) {
  const [sellerRecords, setSellerRecords] = useState([]);
  const [buyerRecords, setBuyerRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingSeller, setDownloadingSeller] = useState(false);
  const [downloadingBuyer, setDownloadingBuyer] = useState(false);
  const [showAddSeller, setShowAddSeller] = useState(false);
  const [savingSeller, setSavingSeller] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [sellerForm, setSellerForm] = useState({
    seller_name: '',
    commodity: commodity || 'Onion',
    available_quantity_quintals: '',
    price_per_quintal: '',
    location: market || 'Hubballi',
    contact_details: '',
    email: '',
    quantity_bags: '',
    mandi_charges: '0',
    amount_paid: '',
    payment_mode: 'UPI',
    buyer_agent_name: '',
    order_status: 'AVAILABLE',
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sellersRes, buyersRes] = await Promise.all([
        agriApi.sellerReports(),
        agriApi.buyerReports(),
      ]);
      setSellerRecords(sellersRes.records || []);
      setBuyerRecords(buyersRes.records || []);
    } catch (err) {
      setError(err.message || 'Failed to load reports from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleDownloadSellerPdf = async () => {
    setDownloadingSeller(true);
    setError('');
    setMessage('');
    try {
      const filename = await agriApi.downloadReportPdf('sellers', 'seller_register.pdf');
      setMessage(`Seller Sales Register PDF downloaded (${filename}).`);
    } catch (err) {
      setError(err.message || 'Failed to download Seller Sales Register PDF.');
    } finally {
      setDownloadingSeller(false);
    }
  };

  const handleDownloadBuyerPdf = async () => {
    setDownloadingBuyer(true);
    setError('');
    setMessage('');
    try {
      const filename = await agriApi.downloadReportPdf('buyers', 'buyer_register.pdf');
      setMessage(`Buyer Purchase Register PDF downloaded (${filename}).`);
    } catch (err) {
      setError(err.message || 'Failed to download Buyer Purchase Register PDF.');
    } finally {
      setDownloadingBuyer(false);
    }
  };

  const handleAddSeller = async (event) => {
    event.preventDefault();
    setSavingSeller(true);
    setError('');
    setMessage('');
    try {
      await agriApi.createSellerListing({
        ...sellerForm,
        available_quantity_quintals: Number(sellerForm.available_quantity_quintals),
        price_per_quintal: Number(sellerForm.price_per_quintal),
        mandi_charges: sellerForm.mandi_charges !== '' ? Number(sellerForm.mandi_charges) : 0,
        amount_paid: sellerForm.amount_paid !== '' ? Number(sellerForm.amount_paid) : null,
      });
      setSellerForm({
        seller_name: '',
        commodity: commodity || 'Onion',
        available_quantity_quintals: '',
        price_per_quintal: '',
        location: market || 'Hubballi',
        contact_details: '',
        email: '',
        quantity_bags: '',
        mandi_charges: '0',
        amount_paid: '',
        payment_mode: 'UPI',
        buyer_agent_name: '',
        order_status: 'AVAILABLE',
      });
      setShowAddSeller(false);
      setMessage('Seller listing saved to database.');
      await loadReports();
    } catch (err) {
      setError(err.message || 'Failed to save seller listing.');
    } finally {
      setSavingSeller(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-emerald-700">Database Records &amp; PDF Exports</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#21392c]">Seller &amp; Buyer Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Live database records for sellers and buyers with downloadable PDF reports.
          </p>
        </div>
        <button
          type="button"
          onClick={loadReports}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#cfe1c7] bg-white px-4 py-2 text-xs font-bold text-[#28734e] shadow-sm hover:bg-[#f0f8eb] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh records
        </button>
      </div>

      {(error || message) && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-sm ${
            error
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {error || message}
        </div>
      )}

      {/* SECTION 1: SELLER REPORTS */}
      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8f0e2] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#21392c]">Seller Reports</h2>
              <span className="rounded-full bg-[#e1f3df] px-2.5 py-0.5 text-xs font-bold text-[#28734e]">
                {sellerRecords.length} {sellerRecords.length === 1 ? 'record' : 'records'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              All seller crop listings and farmer supply offers stored in the database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddSeller((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfe1c7] bg-[#f8fbf5] px-3.5 py-2 text-xs font-bold text-[#28734e] hover:bg-[#eef7e7]"
            >
              <Plus className="h-3.5 w-3.5" />
              {showAddSeller ? 'Close form' : 'Add seller listing'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSellerPdf}
              disabled={downloadingSeller}
              className="inline-flex items-center gap-2 rounded-xl bg-[#21875b] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#176d49] disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloadingSeller ? 'Generating PDF…' : 'Download Seller Sales Register (PDF)'}
            </button>
          </div>
        </div>

        {showAddSeller && (
          <form onSubmit={handleAddSeller} className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-[#d9e6d1] bg-[#f8fbf5] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-semibold text-slate-700">
              Seller name
              <input
                required
                minLength={2}
                maxLength={120}
                value={sellerForm.seller_name}
                onChange={(e) => setSellerForm({ ...sellerForm, seller_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Crop / product name
              <select
                value={sellerForm.commodity}
                onChange={(e) => setSellerForm({ ...sellerForm, commodity: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              >
                {(crops.length ? crops : [commodity]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Available quantity (quintals)
              <input
                required
                type="number"
                min="0.1"
                step="0.1"
                value={sellerForm.available_quantity_quintals}
                onChange={(e) => setSellerForm({ ...sellerForm, available_quantity_quintals: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Price per quintal (₹)
              <input
                required
                type="number"
                min="1"
                step="0.01"
                value={sellerForm.price_per_quintal}
                onChange={(e) => setSellerForm({ ...sellerForm, price_per_quintal: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Location
              <select
                value={sellerForm.location}
                onChange={(e) => setSellerForm({ ...sellerForm, location: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              >
                {(markets.length ? markets : [market]).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Contact details
              <input
                required
                minLength={5}
                maxLength={60}
                placeholder="Mobile number"
                value={sellerForm.contact_details}
                onChange={(e) => setSellerForm({ ...sellerForm, contact_details: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Email (optional)
              <input
                type="email"
                maxLength={120}
                placeholder="seller@example.com"
                value={sellerForm.email}
                onChange={(e) => setSellerForm({ ...sellerForm, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Quantity / Bags (optional)
              <input
                maxLength={40}
                placeholder="e.g. 50 bags"
                value={sellerForm.quantity_bags}
                onChange={(e) => setSellerForm({ ...sellerForm, quantity_bags: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Mandi / Hamali charges (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={sellerForm.mandi_charges}
                onChange={(e) => setSellerForm({ ...sellerForm, mandi_charges: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Amount paid (₹, optional)
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Leave blank if pending"
                value={sellerForm.amount_paid}
                onChange={(e) => setSellerForm({ ...sellerForm, amount_paid: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Payment mode
              <select
                value={sellerForm.payment_mode}
                onChange={(e) => setSellerForm({ ...sellerForm, payment_mode: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              >
                <option value="UPI">UPI</option>
                <option value="Bank">Bank</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Buyer / Agent name (optional)
              <input
                maxLength={120}
                placeholder="Agent or buyer name"
                value={sellerForm.buyer_agent_name}
                onChange={(e) => setSellerForm({ ...sellerForm, buyer_agent_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Order status
              <select
                value={sellerForm.order_status}
                onChange={(e) => setSellerForm({ ...sellerForm, order_status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#d5e2ce] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="RESERVED">RESERVED</option>
                <option value="SOLD">SOLD</option>
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingSeller}
                className="w-full rounded-lg bg-[#21875b] px-4 py-2 text-xs font-bold text-white hover:bg-[#176d49] disabled:opacity-60"
              >
                {savingSeller ? 'Saving…' : 'Save seller listing'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-6 text-center text-sm text-slate-600">
            Loading seller records…
          </p>
        ) : !sellerRecords.length ? (
          <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-6 text-center text-sm text-slate-600">
            No seller records found in the database yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#dce8d4] bg-[#f4f8ee] text-[#21392c]">
                  <th className="p-3 font-bold">Seller name</th>
                  <th className="p-3 font-bold">Crop / product name</th>
                  <th className="p-3 font-bold">Available quantity (qtl)</th>
                  <th className="p-3 font-bold">Price per quintal</th>
                  <th className="p-3 font-bold">Location</th>
                  <th className="p-3 font-bold">Contact details</th>
                  <th className="p-3 font-bold">Listing date</th>
                  <th className="p-3 font-bold">Order status</th>
                  <th className="p-3 font-bold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebf2e5]">
                {sellerRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#f8fbf5]">
                    <td className="p-3 font-semibold text-[#25392d]">{rec.seller_name}</td>
                    <td className="p-3 text-slate-700">{rec.commodity}</td>
                    <td className="p-3 text-slate-700">
                      {rec.available_quantity_quintals != null ? `${Number(rec.available_quantity_quintals).toLocaleString('en-IN')} qtl` : '—'}
                    </td>
                    <td className="p-3 font-semibold text-emerald-800">{formatPrice(rec.price_per_quintal)}</td>
                    <td className="p-3 text-slate-700">{rec.location}</td>
                    <td className="p-3 text-slate-700">{rec.contact_details}{rec.email ? ` · ${rec.email}` : ''}</td>
                    <td className="p-3 text-slate-500">{formatDate(rec.listing_date)}</td>
                    <td className="p-3"><StatusBadge status={rec.order_status} /></td>
                    <td className="p-3 text-slate-600">{rec.source === 'ai_bot' ? 'AI Bot' : 'Human'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 2: BUYER REPORTS */}
      <section className="rounded-2xl border border-[#d9e6d1] bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8f0e2] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#21392c]">Buyer Reports</h2>
              <span className="rounded-full bg-[#e1f3df] px-2.5 py-0.5 text-xs font-bold text-[#28734e]">
                {buyerRecords.length} {buyerRecords.length === 1 ? 'record' : 'records'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              All buyer purchase requests and enquiries recorded in the database.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadBuyerPdf}
            disabled={downloadingBuyer}
            className="inline-flex items-center gap-2 rounded-xl bg-[#21875b] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#176d49] disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloadingBuyer ? 'Generating PDF…' : 'Download Buyer Purchase Register (PDF)'}
          </button>
        </div>

        {loading ? (
          <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-6 text-center text-sm text-slate-600">
            Loading buyer records…
          </p>
        ) : !buyerRecords.length ? (
          <p className="rounded-xl border border-dashed border-[#cbd9c4] bg-[#f7faf4] p-6 text-center text-sm text-slate-600">
            No buyer records found in the database yet. Submit a buyer request in the Buyers tab to see records here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#dce8d4] bg-[#f4f8ee] text-[#21392c]">
                  <th className="p-3 font-bold">Buyer / company name</th>
                  <th className="p-3 font-bold">Required crop / product</th>
                  <th className="p-3 font-bold">Required quantity (qtl)</th>
                  <th className="p-3 font-bold">Expected price</th>
                  <th className="p-3 font-bold">Location</th>
                  <th className="p-3 font-bold">Contact details</th>
                  <th className="p-3 font-bold">Request date</th>
                  <th className="p-3 font-bold">Purchase status</th>
                  <th className="p-3 font-bold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ebf2e5]">
                {buyerRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#f8fbf5]">
                    <td className="p-3 font-semibold text-[#25392d]">{rec.buyer_name}</td>
                    <td className="p-3 text-slate-700">{rec.commodity}</td>
                    <td className="p-3 text-slate-700">
                      {rec.required_quantity_quintals != null ? `${Number(rec.required_quantity_quintals).toLocaleString('en-IN')} qtl` : '—'}
                    </td>
                    <td className="p-3 font-semibold text-emerald-800">{formatPrice(rec.expected_price)}</td>
                    <td className="p-3 text-slate-700">{rec.location}</td>
                    <td className="p-3 text-slate-700">{rec.contact_details}{rec.email ? ` · ${rec.email}` : ''}</td>
                    <td className="p-3 text-slate-500">{formatDate(rec.request_date)}</td>
                    <td className="p-3"><StatusBadge status={rec.purchase_status} /></td>
                    <td className="p-3 text-slate-600">{rec.source === 'ai_bot' ? 'AI Bot' : 'Human'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
