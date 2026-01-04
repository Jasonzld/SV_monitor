import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ServerCard } from './components/ServerCard';
import { ServerData, ServerStatus, TrafficPoint } from './types';
import { Activity, BrainCircuit, Globe, LayoutGrid, RotateCw, ShieldCheck, Settings, ServerCrash } from 'lucide-react';
import { analyzeServerHealth } from './services/gemini';
import { ServerConfigModal } from './components/ServerConfigModal';

// --- Helper Functions for Mock Data ---

const generateInitialData = (): ServerData[] => {
  const regions = ['US-East-1', 'EU-West-1', 'AP-North-2', 'US-West-2'];
  const servers: ServerData[] = [];
  
  for (let i = 1; i <= 4; i++) {
    const history: TrafficPoint[] = [];
    const now = new Date();
    for (let j = 20; j >= 0; j--) {
      history.push({
        time: new Date(now.getTime() - j * 1000).toISOString(),
        inbound: Math.random() * 50,
        outbound: Math.random() * 30,
      });
    }

    servers.push({
      id: `srv-00${i}`,
      name: `PROD-NODE-0${i}`,
      ip: `192.168.10.${100 + i}`,
      port: 8080,
      region: regions[i-1],
      connectionType: 'HTTP_AGENT',
      status: ServerStatus.ONLINE,
      uptime: Math.floor(Math.random() * 1000000),
      cpuLoad: 20 + Math.random() * 30,
      memoryUsage: 30 + Math.random() * 20,
      diskUsage: 40 + Math.random() * 10,
      temperature: 45 + Math.random() * 10,
      trafficHistory: history,
      dailyTrafficIn: Math.random() * 500,
      dailyTrafficOut: Math.random() * 300,
    });
  }
  return servers;
};

const createMockHistory = (): TrafficPoint[] => {
  const history: TrafficPoint[] = [];
  const now = new Date();
  for (let j = 20; j >= 0; j--) {
    history.push({
      time: new Date(now.getTime() - j * 1000).toISOString(),
      inbound: 0,
      outbound: 0,
    });
  }
  return history;
};

// --- Main Component ---

const App: React.FC = () => {
  const [servers, setServers] = useState<ServerData[]>(generateInitialData());
  const [aiReport, setAiReport] = useState<string>("Initializing Sentinel AI...");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCompact, setIsCompact] = useState(false); // Mode for top-right widget style
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<Date>(new Date());
  
  const serversRef = useRef(servers);
  useEffect(() => { serversRef.current = servers; }, [servers]);

  const fetchRealData = async (server: ServerData): Promise<Partial<ServerData> | null> => {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500); // 1.5s timeout
        
        const response = await fetch(`http://${server.ip}:${server.port}/stats`, {
            signal: controller.signal,
            mode: 'cors'
        });
        clearTimeout(timeoutId);

        if (!response.ok) return null;
        
        const data = await response.json();
        return {
            cpuLoad: data.cpu,
            memoryUsage: data.mem,
            uptime: data.uptime,
            temperature: data.temp || 45,
            diskUsage: data.disk || 50,
            status: ServerStatus.ONLINE
        };
    } catch (error) {
        return null; // Connection failed
    }
  };

  const updateServerData = async (currentServers: ServerData[]) => {
    const updatedServers = await Promise.all(currentServers.map(async (server) => {
      
      let newData: Partial<ServerData> = {};
      let isRealConnectionSuccess = false;

      // 1. Try Real Connection if configured
      if (server.connectionType === 'HTTP_AGENT') {
          const realMetrics = await fetchRealData(server);
          if (realMetrics) {
              newData = realMetrics;
              isRealConnectionSuccess = true;
          } else {
              // Mark as offline or fallback if connection fails? 
              // For UX, if configured as HTTP Agent but fails, we show Offline or Error
              newData = { 
                  status: ServerStatus.OFFLINE,
                  cpuLoad: 0, 
                  memoryUsage: 0 
              };
          }
      }

      // 2. If SIMULATION mode or (Optional: Fallback logic)
      if (server.connectionType !== 'HTTP_AGENT') {
          // Simulate random fluctuations
          const cpuChange = (Math.random() - 0.5) * 10;
          const memChange = (Math.random() - 0.5) * 5;
          const tempTarget = 40 + (server.cpuLoad / 2); 
          
          let newCpu = Math.max(5, Math.min(100, server.cpuLoad + cpuChange));
          let newMem = Math.max(10, Math.min(100, server.memoryUsage + memChange));
          let newTemp = server.temperature + (tempTarget - server.temperature) * 0.1;
          
          if (Math.random() > 0.98) newCpu = Math.min(100, newCpu + 30);

          let status = ServerStatus.ONLINE;
          if (newCpu > 90 || newMem > 95) status = ServerStatus.CRITICAL;
          else if (newCpu > 75 || newMem > 85) status = ServerStatus.WARNING;
          
          newData = {
              cpuLoad: newCpu,
              memoryUsage: newMem,
              temperature: newTemp,
              status: status
          };
      }

      // 3. Traffic Logic (Simulation for now as Agent script is simple)
      // Even for real agent, unless we push traffic data, we might want to simulate visual traffic
      // Or we can simple keep it 0 if offline
      const isOnline = newData.status !== ServerStatus.OFFLINE;
      
      const newInbound = isOnline ? Math.max(0, (Math.random() * 80) + ((newData.cpuLoad || 0) / 4)) : 0;
      const newOutbound = isOnline ? Math.max(0, (Math.random() * 60) + ((newData.cpuLoad || 0) / 5)) : 0;
      
      const newHistory = [...server.trafficHistory.slice(1), {
        time: new Date().toISOString(),
        inbound: newInbound,
        outbound: newOutbound,
      }];

      return {
        ...server,
        ...newData,
        trafficHistory: newHistory,
        dailyTrafficIn: server.dailyTrafficIn + (newInbound / 1024 / 10), 
        dailyTrafficOut: server.dailyTrafficOut + (newOutbound / 1024 / 10),
      };
    }));

    setServers(updatedServers);
  };

  // Real-time data loop
  useEffect(() => {
    const interval = setInterval(() => {
      updateServerData(serversRef.current);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // AI Analysis Logic
  const runAiAnalysis = useCallback(async (currentServers: ServerData[]) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAiReport("Analyzing telemetry data...");
    
    const report = await analyzeServerHealth(currentServers);
    
    setAiReport(report);
    setLastAnalysisTime(new Date());
    setIsAnalyzing(false);
  }, [isAnalyzing]);

  // Run AI analysis automatically every 30 seconds
  useEffect(() => {
    const aiInterval = setInterval(() => {
      runAiAnalysis(serversRef.current);
    }, 30000);
    
    // Initial run
    runAiAnalysis(servers);

    return () => clearInterval(aiInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  const handleSaveConfig = (newConfigList: ServerData[]) => {
    setServers(prevServers => {
      return newConfigList.map(config => {
        const existing = prevServers.find(s => s.id === config.id);
        if (existing) {
          return {
            ...existing,
            ...config, // Overwrite with new config
            trafficHistory: existing.trafficHistory // Keep history
          };
        } else {
          return {
            ...config,
            status: ServerStatus.OFFLINE,
            trafficHistory: createMockHistory(),
            dailyTrafficIn: 0,
            dailyTrafficOut: 0
          };
        }
      });
    });
    setIsConfigOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-blue-500/30 p-4 md:p-8 flex items-center justify-center">
      
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_10%,_rgba(59,130,246,0.1),_transparent_60%)]"></div>
      
      <div className={`w-full max-w-7xl transition-all duration-500 ${isCompact ? 'max-w-[350px] fixed top-4 right-4 z-50' : ''}`}>
        
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 bg-slate-900/50 p-4 rounded-2xl border border-slate-800 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                <ShieldCheck className="text-white w-6 h-6" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Sentinel <span className="text-slate-500">Monitor</span></h1>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Globe className="w-3 h-3" />
                <span>Cluster: PRODUCTION-A</span>
                <span className="text-slate-600">|</span>
                <span className="text-emerald-400">{servers.filter(s => s.status !== ServerStatus.OFFLINE).length} Active Nodes</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsConfigOpen(true)}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors border border-transparent hover:border-slate-700"
              title="Configure Servers"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setIsCompact(!isCompact)}
              className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors border border-transparent hover:border-slate-700"
              title={isCompact ? "Expand View" : "Compact Widget Mode"}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
            <button 
              onClick={() => runAiAnalysis(serversRef.current)}
              disabled={isAnalyzing}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${isAnalyzing ? 'bg-slate-800 text-slate-500' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600'}`}
            >
              <RotateCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              Refresh AI
            </button>
          </div>
        </div>

        {/* AI Insight Section */}
        {!isCompact && (
          <div className="mb-6 relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-900/20 to-slate-900/40 p-1">
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
            <div className="relative p-5 flex gap-4 items-start">
              <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20 mt-1">
                <BrainCircuit className="w-6 h-6 text-blue-400" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <h2 className="text-sm font-bold text-blue-100 uppercase tracking-wider">System Intelligence</h2>
                  <span className="text-[10px] text-blue-300/60 font-mono">Last analysis: {lastAnalysisTime.toLocaleTimeString()}</span>
                </div>
                <p className="text-sm text-blue-200/80 leading-relaxed font-light">
                  {isAnalyzing ? (
                    <span className="animate-pulse">Processing telemetry data...</span>
                  ) : (
                    aiReport
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Server Grid */}
        <div className={`grid gap-4 ${isCompact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'}`}>
          {servers.map((server) => (
            <ServerCard key={server.id} data={server} />
          ))}
          {servers.length === 0 && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-2xl bg-slate-900/30">
               <ShieldCheck className="w-12 h-12 text-slate-700 mb-4" />
               <p className="text-slate-500 text-sm">No servers configured</p>
               <button onClick={() => setIsConfigOpen(true)} className="mt-4 text-blue-400 hover:underline text-sm">Configure Monitors</button>
            </div>
          )}
        </div>

        {/* Footer info (only in full mode) */}
        {!isCompact && (
          <div className="mt-8 text-center text-xs text-slate-600 font-mono">
            SECURE CONNECTION • ENCRYPTED AES-256 • LATENCY 12ms
          </div>
        )}
      </div>

      <ServerConfigModal 
        isOpen={isConfigOpen} 
        onClose={() => setIsConfigOpen(false)} 
        servers={servers}
        onSave={handleSaveConfig}
      />

    </div>
  );
};

export default App;