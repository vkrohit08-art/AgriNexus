import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const ROUTE_COLORS = ['#0f766e', '#7c3aed', '#d97706', '#0284c7', '#be185d'];

export default function RedistributionMap({
  marketNodes = [],
  opportunities = [],
  routesByKey = {},
  selectedIndex = 0,
  onSelectOpportunity,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const selectedOp = opportunities[selectedIndex] || null;
  const selectedSrc = selectedOp?.source_market;
  const selectedDst = selectedOp?.destination_market;

  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current).setView([14.8, 76.0], 6.5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(mapRef.current);
    }
    const map = mapRef.current;

    // Clear existing non-tile layers
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });

    const boundsPoints = [];

    // 1. Render OSRM road routes (non-selected first, selected on top)
    opportunities.forEach((op, idx) => {
      const key = `${op.source_market}::${op.destination_market}`;
      const routeData = routesByKey[key];
      if (!routeData || !Array.isArray(routeData.geometry) || routeData.geometry.length < 2) {
        return; // Never draw a straight-line fallback route
      }
      const isSelected = idx === selectedIndex;
      const color = isSelected ? '#2563eb' : ROUTE_COLORS[idx % ROUTE_COLORS.length];

      const polyline = L.polyline(routeData.geometry, {
        color,
        weight: isSelected ? 5 : 3,
        opacity: isSelected ? 0.95 : 0.6,
        dashArray: isSelected ? null : '7, 7',
      });

      polyline.bindPopup(
        `<div style="font-size:12px;line-height:1.4">
          <strong>${routeData.source_market_name} → ${routeData.destination_market_name}</strong><br/>
          Road Distance: <b>${routeData.road_distance_km} km</b><br/>
          Est. Travel Time: <b>${Math.floor(routeData.travel_duration_minutes / 60)}h ${Math.round(routeData.travel_duration_minutes % 60)}m</b><br/>
          Transfer Qty: ${op.transfer_quantity_tonnes} t<br/>
          Net Benefit: ₹${op.estimated_net_benefit.toLocaleString()}
        </div>`
      );
      polyline.on('click', () => onSelectOpportunity?.(idx));
      polyline.addTo(map);

      if (isSelected) {
        routeData.geometry.forEach((pt) => boundsPoints.push(pt));
      }
    });

    // 2. Render verified APMC market markers
    marketNodes.forEach((m) => {
      if (!m.verified || !Array.isArray(m.coords) || m.coords.length !== 2) return;
      const [lat, lng] = m.coords;
      if (typeof lat !== 'number' || typeof lng !== 'number') return;

      const isSelectedMarket = m.market === selectedSrc || m.market === selectedDst;
      let fillColor = '#64748b'; // Balanced
      if (isSelectedMarket) {
        fillColor = '#2563eb'; // Blue: Selected market
      } else if (m.status === 'SURPLUS') {
        fillColor = '#16a34a'; // Green: Surplus / Source
      } else if (m.status === 'SHORTAGE') {
        fillColor = '#dc2626'; // Red: Deficit / Destination
      }

      const roleTag =
        m.market === selectedSrc
          ? ' (Selected Source)'
          : m.market === selectedDst
          ? ' (Selected Destination)'
          : '';

      const marker = L.circleMarker([lat, lng], {
        radius: isSelectedMarket ? 11 : 8,
        color: isSelectedMarket ? '#0a192f' : '#ffffff',
        weight: isSelectedMarket ? 3 : 2,
        fillColor,
        fillOpacity: 0.95,
      });

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.45;min-width:210px">
          <div style="font-weight:700;color:#0a192f;margin-bottom:2px">${m.market_name}${roleTag}</div>
          <div style="color:#475569;font-size:11px;margin-bottom:6px">${m.category}</div>
          <div><b>Status:</b> ${m.status} (${m.supply_gap_tonnes > 0 ? '+' : ''}${m.supply_gap_tonnes} t/day)</div>
          <div><b>Available Arrivals:</b> ${m.available_quantity_tonnes} t/day</div>
          <div><b>Estimated Demand:</b> ${m.estimated_demand_tonnes} t/day</div>
          <div><b>Modal Price:</b> ₹${m.latest_price}/qtl</div>
          <div style="margin-top:5px;color:#334155;font-size:11px"><b>Address:</b> ${m.address}</div>
        </div>`
      );
      marker.addTo(map);

      if (!selectedOp) {
        boundsPoints.push([lat, lng]);
      } else if (isSelectedMarket) {
        boundsPoints.push([lat, lng]);
      }
    });

    // 3. Auto-zoom to fit the selected route and its markers
    if (boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [45, 45], maxZoom: 11 });
    }
    map.invalidateSize();
  }, [marketNodes, opportunities, routesByKey, selectedIndex, selectedSrc, selectedDst, selectedOp, onSelectOpportunity]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      mapRef.current?.invalidateSize();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-2">
      <div className="map-section border border-[#d9e6d1] shadow-sm">
        <div ref={containerRef} className="h-full w-full" />
      </div>
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-emerald-600 inline-block" /> Surplus / Source Market
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-600 inline-block" /> Deficit / Destination Market
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-blue-600 inline-block" /> Selected Route Markets &amp; Road Path
        </span>
      </div>
    </div>
  );
}
