import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  Compass,
  Cpu,
  Database,
  Gauge,
  LayoutDashboard,
  Leaf,
  Map as MapIcon,
  Menu,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import LoadingIntroPage from './components/LoadingIntroPage';
import {
  DataManagementPage,
  OverviewPage,
  PriceForecastingPage,
  SupplyDemandPage,
} from './components/CorePages';
import {
  DigitalTwinPage,
  PerishabilityPage,
  SaturationAlertsPage,
  SmartSellingPage,
} from './components/InnovationPagesA';
import {
  CollectiveTransportPage,
  DataQualityPage,
  ExplainableAiPage,
  FarmerProfitPage,
  ForecastReliabilityPage,
  RedistributionPage,
} from './components/InnovationPagesB';
import { agriApi } from './services/api';
import NavigationBar from './components/nexus/NavigationBar';
import Sidebar from './components/nexus/Sidebar';
import Footer from './components/nexus/Footer';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard },
  { id: 'data', label: 'Data Management', icon: Database },
  { id: 'forecast', label: 'Price Forecasting', icon: TrendingUp },
  { id: 'supply-demand', label: 'Supply-Demand Analysis', icon: Scale },
  { id: 'smart-sell', label: 'Smart Selling Decisions', icon: Compass },
  { id: 'perishability', label: 'Perishability Analysis', icon: Leaf },
  { id: 'digital-twin', label: 'Mandi Digital Twin', icon: Cpu },
  { id: 'saturation', label: 'Market Saturation Alerts', icon: AlertTriangle },
  { id: 'farmer-profit', label: 'Farmer Profit Intelligence', icon: UserCheck },
  { id: 'collective', label: 'Collective Transport', icon: Truck },
  { id: 'xai', label: 'Explainable AI', icon: BrainCircuit },
  { id: 'reliability', label: 'Forecast Reliability', icon: Gauge },
  { id: 'redistribution', label: 'Crop Redistribution', icon: MapIcon },
  { id: 'data-quality', label: 'Data Quality Monitoring', icon: ShieldCheck },
];

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [crops, setCrops] = useState(['Onion', 'Tomato', 'Potato', 'Rice', 'Maize']);
  const [markets, setMarkets] = useState(['Hubballi', 'Bengaluru', 'Belagavi']);
  const [metadata, setMetadata] = useState(null);
  const [commodity, setCommodity] = useState('Onion');
  const [market, setMarket] = useState('Hubballi');
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    agriApi
      .metadata()
      .then((meta) => {
        setMetadata(meta);
        if (meta?.crops?.length) setCrops(meta.crops.map((c) => c.commodity));
        if (meta?.markets?.length) setMarkets(meta.markets.map((m) => m.market));
        setBackendStatus('connected');
      })
      .catch(() => setBackendStatus('offline'));
  }, []);

  if (showIntro) {
    return <LoadingIntroPage onComplete={() => setShowIntro(false)} />;
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewPage
            commodity={commodity}
            market={market}
            metadata={metadata}
            crops={crops}
            onNavigate={setActiveTab}
          />
        );
      case 'data':
        return <DataManagementPage />;
      case 'forecast':
        return <PriceForecastingPage commodity={commodity} market={market} />;
      case 'supply-demand':
        return <SupplyDemandPage commodity={commodity} />;
      case 'smart-sell':
        return <SmartSellingPage commodity={commodity} market={market} />;
      case 'perishability':
        return <PerishabilityPage commodity={commodity} market={market} />;
      case 'digital-twin':
        return <DigitalTwinPage commodity={commodity} market={market} />;
      case 'saturation':
        return <SaturationAlertsPage commodity={commodity} />;
      case 'farmer-profit':
        return <FarmerProfitPage commodity={commodity} market={market} markets={markets} />;
      case 'collective':
        return <CollectiveTransportPage commodity={commodity} markets={markets} />;
      case 'xai':
        return <ExplainableAiPage commodity={commodity} market={market} />;
      case 'reliability':
        return <ForecastReliabilityPage commodity={commodity} market={market} />;
      case 'redistribution':
        return <RedistributionPage commodity={commodity} />;
      case 'data-quality':
        return <DataQualityPage commodity={commodity} />;
      default:
        return (
          <OverviewPage
            commodity={commodity}
            market={market}
            metadata={metadata}
            crops={crops}
            onNavigate={setActiveTab}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-[#050d1a] text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        navItems={NAV_ITEMS}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onReplayIntro={() => setShowIntro(true)}
        backendStatus={backendStatus}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <NavigationBar
          activeTab={activeTab}
          onNavigate={setActiveTab}
          onToggleSidebar={() => setSidebarOpen(true)}
          crops={crops}
          markets={markets}
          commodity={commodity}
          market={market}
          onCommodityChange={setCommodity}
          onMarketChange={setMarket}
          backendStatus={backendStatus}
        />

        <main className="flex-1 p-4 sm:p-6">{renderPage()}</main>

        <Footer onNavigate={setActiveTab} />
      </div>
    </div>
  );
}
