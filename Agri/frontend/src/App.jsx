import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  CloudRain,
  Compass,
  Cpu,
  Database,
  FileSpreadsheet,
  Gauge,
  Home,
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
  Users,
  X,
} from 'lucide-react';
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
import { BuyersPage } from './components/CorePages';
import ReportsPage from './components/ReportsPage';
import WeatherProtectionPage from './components/WeatherProtectionPage';
import { LanguageProvider } from './i18n';
import AIChatbot from './components/AIChatbot';

const NAV_ITEMS = [
  { id: 'overview', label: 'Home', icon: Home },
  { id: 'forecast', label: 'Market Prices', icon: TrendingUp },
  { id: 'supply-demand', label: 'Compare Markets', icon: Scale },
  { id: 'smart-sell', label: 'Best Place to Sell', icon: Compass },
  { id: 'buyers', label: 'Buyers', icon: Users },
  { id: 'weather', label: 'Weather & Crop Protection', icon: CloudRain },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
];

export default function App() {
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

  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewPage
            commodity={commodity}
            market={market}
            metadata={metadata}
            crops={crops}
            markets={markets}
            onMarketChange={setMarket}
            onNavigate={setActiveTab}
          />
        );
      case 'data':
        return <DataManagementPage />;
      case 'forecast':
        return <PriceForecastingPage commodity={commodity} market={market} crops={crops} markets={markets} onCommodityChange={setCommodity} onMarketChange={setMarket} />;
      case 'supply-demand':
        return <SupplyDemandPage commodity={commodity} />;
      case 'smart-sell':
        return <SmartSellingPage commodity={commodity} market={market} markets={markets} onMarketChange={setMarket} />;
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
      case 'buyers':
        return <BuyersPage commodity={commodity} market={market} crops={crops} onCommodityChange={setCommodity} />;
      case 'weather':
        return <WeatherProtectionPage crops={crops} markets={markets} commodity={commodity} market={market} />;
      case 'reports':
        return <ReportsPage crops={crops} markets={markets} commodity={commodity} market={market} />;
      default:
        return (
          <OverviewPage
            commodity={commodity}
            market={market}
            metadata={metadata}
            crops={crops}
            markets={markets}
            onMarketChange={setMarket}
            onNavigate={setActiveTab}
          />
        );
    }
  };

  return (
    <LanguageProvider>
    <div className="farmer-light-ui flex min-h-screen bg-[#f0f6e9] text-[#26382d]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-emerald-950/30 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        navItems={NAV_ITEMS}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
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

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{renderPage()}</main>

        <Footer onNavigate={setActiveTab} />
      </div>
      <AIChatbot currentPage={activeTab} commodity={commodity} market={market} />
    </div>
    </LanguageProvider>
  );
}
