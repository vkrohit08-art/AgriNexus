import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Info, MapPin } from 'lucide-react';

export default function KarnatakaMarketMap({
  commodity,
  marketsMeta = [],
  supplyDemandMarkets = [],
  statusFilter = 'ALL',
  onFilterChange,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const sdByMarket = {};
  supplyDemandMarkets.forEach((m) => {
    sdByMarket[m.market] = m;
  });

  const verifiedMarkets = marketsMeta.filter(
    (m) => m.verified && typeof m.lat === 'number' && typeof m.lng === 'number'
  );
  const unverifiedMarkets = marketsMeta.filter((m) => !m.verified);
  const matchingVerifiedCount = verifiedMarkets.filter((meta) => {
    const status = (sdByMarket[meta.market]?.status || 'BALANCED').toUpperCase();
    return statusFilter === 'ALL' || status.includes(statusFilter);
  }).length;

  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, { zoomControl: true }).setView([14.8, 75.9], 6.6);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    const bounds = [];
    verifiedMarkets.forEach((meta) => {
      const sd = sdByMarket[meta.market] || {};
      const status = (sd.status || 'BALANCED').toUpperCase();
      if (statusFilter !== 'ALL' && !status.includes(statusFilter)) return;

      let fillColor = '#facc15'; // Yellow: Balanced
      if (status.includes('SURPLUS')) fillColor = '#22c55e'; // Green: Excess Supply
      else if (status.includes('SHORTAGE')) fillColor = '#ef4444'; // Red: Shortage

      const marker = L.circleMarker([meta.lat, meta.lng], {
        radius: 10,
        color: '#041f14',
        weight: 2.5,
        fillColor,
        fillOpacity: 0.95,
      });

      const gapVal = sd.supply_gap_tonnes ?? 0;
      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;min-width:210px;color:#0f172a">
          <div style="font-weight:800;font-size:13px;margin-bottom:2px">${meta.market_name}</div>
          <div style="color:#475569;font-size:11px;margin-bottom:6px">${meta.market} • ${commodity}</div>
          <div><b>Status:</b> ${status}</div>
          <div><b>Modal Price:</b> ₹${sd.latest_price ?? '-'} /qtl</div>
          <div><b>Crop Arrivals:</b> ${sd.available_quantity_tonnes ?? '-'} t/day</div>
          <div><b>Est. Demand:</b> ${sd.estimated_demand_tonnes ?? '-'} t/day</div>
          <div><b>Supply-Demand Gap:</b> ${gapVal > 0 ? `+${gapVal}` : gapVal} t/day</div>
        </div>`
      );
      marker.addTo(map);
      bounds.push([meta.lat, meta.lng]);
    });

    if (bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 8 });
    }
  }, [commodity, marketsMeta, supplyDemandMarkets, statusFilter]);

  return (
    <div className="nexus-glass rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-white sm:text-lg">
            <MapPin className="h-5 w-5 text-emerald-400" /> Karnataka Agricultural Market Map
          </h2>
          <p className="text-xs text-slate-300">
            Verified APMC coordinates &amp; live supply-demand status for {commodity}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {[
            { id: 'ALL', label: 'All Mandis' },
            { id: 'SURPLUS', label: 'Excess Supply' },
            { id: 'BALANCED', label: 'Balanced' },
            { id: 'SHORTAGE', label: 'Shortage' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => onFilterChange(btn.id)}
              className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                statusFilter === btn.id
                  ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <div ref={containerRef} className="h-80 w-full rounded-xl border border-emerald-500/25 sm:h-96" />
        {matchingVerifiedCount === 0 && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[400] rounded-xl border border-emerald-400/35 bg-[#061224]/90 px-3.5 py-2 text-xs text-slate-200 backdrop-blur-md">
            No verified markets currently report <strong className="text-emerald-300">{statusFilter}</strong> status for{' '}
            <strong className="text-white">{commodity}</strong> on the latest dataset date.
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-500" /> Excess Supply</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Balanced Market</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Supply Shortage</span>
        </div>
        {unverifiedMarkets.length > 0 && (
          <div className="inline-flex items-center gap-1.5 text-amber-300/90">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>
              Unverified POI coordinates excluded from map: {unverifiedMarkets.map((u) => u.market).join(', ')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
