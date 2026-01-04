import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save, Server, MonitorCheck, Terminal, Network, Shield, Copy, Check, Loader2, Code, Play, BookOpen, AlertCircle } from 'lucide-react';
import { ServerData, ConnectionType } from '../types';

interface ServerConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  servers: ServerData[];
  onSave: (servers: ServerData[]) => void;
}

const REAL_AGENT_CODE = `/**
 * Sentinel Agent - Lightweight System Monitor
 * No npm install required. Uses standard Node.js libraries.
 * 
 * Usage: 
 * 1. Save as agent.js
 * 2. Run: node agent.js
 */

const http = require('http');
const os = require('os');

const PORT = 8080;

const server = http.createServer((req, res) => {
  // CORS: Allow dashboard to access data
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/stats') {
    try {
      const cpus = os.cpus();
      const load = os.loadavg()[0]; // 1 min load average
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      
      // Calculate CPU Usage %
      // Note: os.loadavg is loosely correlated to %. 
      // For accurate % in Node without native modules, this is an estimation.
      const cpuUsage = Math.min(100, (load / cpus.length) * 100);
      const memUsage = ((totalMem - freeMem) / totalMem) * 100;

      res.end(JSON.stringify({
        cpu: parseFloat(cpuUsage.toFixed(1)),
        mem: parseFloat(memUsage.toFixed(1)),
        uptime: os.uptime(),
        // Mocking disk/temp as standard Node 'os' module doesn't provide them easily
        // In production, use 'systeminformation' package for full details
        disk: 45, 
        temp: 40 + (cpuUsage / 5) 
      }));
    } catch (e) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Internal Error' }));
    }
  } else {
    res.end('Sentinel Agent is Running...');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(\`✅ Sentinel Agent running on port \${PORT}\`);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(\`❌ Port \${PORT} is already in use.\`);
  } else {
    console.error(e);
  }
});`;

export const ServerConfigModal: React.FC<ServerConfigModalProps> = ({ isOpen, onClose, servers, onSave }) => {
  const [localServers, setLocalServers] = useState<ServerData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isTestLoading, setIsTestLoading] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [activeTab, setActiveTab] = useState<'code' | 'guide'>('code');

  // Sync with props when opening
  useEffect(() => {
    if (isOpen) {
      setLocalServers(JSON.parse(JSON.stringify(servers)));
      if (servers.length > 0 && !selectedId) {
        setSelectedId(servers[0].id);
      }
    }
  }, [isOpen, servers]);

  useEffect(() => {
    // Reset test status when switching servers
    setTestStatus('idle');
    setIsTestLoading(false);
    setActiveTab('code');
  }, [selectedId]);

  const handleAddServer = () => {
    const newId = `srv-${Date.now()}`;
    const newServer: ServerData = {
      id: newId,
      name: `NEW-SERVER-${localServers.length + 1}`,
      ip: '127.0.0.1',
      port: 8080,
      region: 'Local',
      connectionType: 'HTTP_AGENT',
      status: 'OFFLINE',
      uptime: 0,
      cpuLoad: 0,
      memoryUsage: 0,
      diskUsage: 0,
      temperature: 0,
      trafficHistory: [],
      dailyTrafficIn: 0,
      dailyTrafficOut: 0
    } as any;
    
    setLocalServers([...localServers, newServer]);
    setSelectedId(newId);
  };

  const handleRemoveServer = (id: string) => {
    const newLists = localServers.filter(s => s.id !== id);
    setLocalServers(newLists);
    if (selectedId === id) {
      setSelectedId(newLists.length > 0 ? newLists[0].id : null);
    }
  };

  const updateField = (id: string, field: keyof ServerData, value: any) => {
    setLocalServers(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
    setTestStatus('idle'); // Reset test on change
  };

  const handleTestConnection = async () => {
    const server = localServers.find(s => s.id === selectedId);
    if (!server) return;

    setIsTestLoading(true);
    setTestStatus('idle');

    if (server.connectionType === 'HTTP_AGENT') {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        
        // Ensure protocol is present
        const url = `http://${server.ip}:${server.port}/stats`;
        const res = await fetch(url, { 
            signal: controller.signal,
            mode: 'cors' 
        });
        clearTimeout(timeoutId);

        if (res.ok) {
            setTestStatus('success');
        } else {
            setTestStatus('failed');
        }
      } catch (e) {
        console.error(e);
        setTestStatus('failed');
      }
    } else {
      // Simulation for other types
      setTimeout(() => {
        setTestStatus(Math.random() > 0.1 ? 'success' : 'failed');
      }, 1000);
    }
    setIsTestLoading(false);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(REAL_AGENT_CODE);
    alert("Code copied!");
  };

  const selectedServer = localServers.find(s => s.id === selectedId);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-5xl bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[750px]">
        
        {/* Sidebar List */}
        <div className="w-full md:w-1/4 border-r border-slate-700 bg-slate-900/50 flex flex-col">
          <div className="p-4 border-b border-slate-700 flex justify-between items-center">
            <h2 className="text-white font-semibold flex items-center gap-2 text-sm">
              <Server className="w-4 h-4 text-blue-400" />
              Inventory
            </h2>
            <button 
              onClick={handleAddServer}
              className="p-1.5 hover:bg-slate-700 rounded-lg text-emerald-400 transition-colors"
              title="Add Server"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {localServers.map(server => (
              <button
                key={server.id}
                onClick={() => setSelectedId(server.id)}
                className={`w-full text-left p-3 rounded-lg flex items-center justify-between group transition-all border ${selectedId === server.id ? 'bg-blue-600/10 border-blue-600/50 text-white shadow-lg shadow-blue-900/20' : 'border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
              >
                <div className="flex flex-col overflow-hidden">
                  <span className="font-medium text-sm truncate">{server.name}</span>
                  <span className={`text-[10px] font-mono truncate ${selectedId === server.id ? 'text-blue-300' : 'text-slate-500'}`}>{server.ip}</span>
                </div>
                {localServers.length > 0 && (
                   <div 
                    onClick={(e) => { e.stopPropagation(); handleRemoveServer(server.id); }}
                    className={`opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-red-500/20 hover:text-red-400 transition-all ${selectedId === server.id ? 'text-white' : 'text-slate-500'}`}
                   >
                     <Trash2 className="w-3.5 h-3.5" />
                   </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Configuration Form */}
        <div className="flex-1 flex flex-col bg-[#0f172a] relative">
          <div className="p-6 border-b border-slate-700/50 flex justify-between items-center bg-slate-900/30">
             <div>
                <h3 className="text-lg font-bold text-slate-100">Server Configuration</h3>
                <p className="text-xs text-slate-500">Manage connection parameters.</p>
             </div>
             <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
               <X className="w-5 h-5" />
             </button>
          </div>
          
          <div className="flex-1 p-8 overflow-y-auto">
            {selectedServer ? (
              <div className="space-y-8 max-w-2xl mx-auto">
                
                {/* General Info */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2 col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Name</label>
                    <input 
                      type="text" 
                      value={selectedServer.name}
                      onChange={(e) => updateField(selectedServer.id, 'name', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 px-4 text-slate-200 text-sm focus:border-blue-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">IP Address</label>
                    <input 
                      type="text" 
                      value={selectedServer.ip}
                      onChange={(e) => updateField(selectedServer.id, 'ip', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 px-4 text-slate-200 font-mono text-sm focus:border-blue-500 outline-none"
                    />
                  </div>
                   <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Port</label>
                    <input 
                      type="number" 
                      value={selectedServer.port || 8080}
                      onChange={(e) => updateField(selectedServer.id, 'port', parseInt(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 px-4 text-slate-200 font-mono text-sm focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                {/* Connection Protocol Selector */}
                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">Connection Method</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'HTTP_AGENT', label: 'Sentinel Agent (Node.js)', icon: Code },
                      { id: 'SSH_SIM', label: 'SSH (Simulated)', icon: Terminal },
                      { id: 'SNMP_SIM', label: 'SNMP (Simulated)', icon: Network },
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => updateField(selectedServer.id, 'connectionType', type.id as ConnectionType)}
                        className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all ${
                          selectedServer.connectionType === type.id 
                            ? 'bg-blue-600/10 border-blue-500 text-blue-400 ring-1 ring-blue-500/50' 
                            : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-600 hover:bg-slate-800'
                        }`}
                      >
                        <type.icon className={`w-6 h-6 mb-2 ${selectedServer.connectionType === type.id ? 'text-blue-400' : 'text-slate-500'}`} />
                        <span className="text-xs font-medium text-center">{type.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* HTTP Agent Section */}
                  {selectedServer.connectionType === 'HTTP_AGENT' && (
                    <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                       <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden">
                          {/* Tabs */}
                          <div className="flex border-b border-slate-800">
                             <button 
                               onClick={() => setActiveTab('code')}
                               className={`px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${activeTab === 'code' ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500' : 'text-slate-500 hover:text-slate-300'}`}
                             >
                                <Code className="w-3.5 h-3.5" /> Source Code
                             </button>
                             <button 
                               onClick={() => setActiveTab('guide')}
                               className={`px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${activeTab === 'guide' ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-500' : 'text-slate-500 hover:text-slate-300'}`}
                             >
                                <BookOpen className="w-3.5 h-3.5" /> How to Deploy
                             </button>
                          </div>

                          {/* Tab Content: Code */}
                          {activeTab === 'code' && (
                            <div className="p-4 bg-[#0b1221]">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-xs text-slate-500 font-mono">agent.js</span>
                                <button onClick={copyCode} className="text-[10px] flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors">
                                   <Copy className="w-3 h-3" /> Copy
                                </button>
                              </div>
                              <div className="relative group">
                                <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto h-48 custom-scrollbar">
                                  <code>{REAL_AGENT_CODE}</code>
                                </pre>
                              </div>
                            </div>
                          )}

                          {/* Tab Content: Guide */}
                          {activeTab === 'guide' && (
                            <div className="p-5 text-sm text-slate-300 space-y-4 bg-slate-900/50">
                               <div className="flex gap-3">
                                  <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-700">1</div>
                                  <div>
                                    <h5 className="font-semibold text-slate-200">Prerequisites</h5>
                                    <p className="text-xs text-slate-500 mt-1">Ensure <strong>Node.js</strong> is installed on your server.</p>
                                    <code className="block bg-black/40 p-1.5 rounded mt-1.5 text-xs text-slate-400 font-mono border border-slate-800">
                                      node -v
                                    </code>
                                  </div>
                               </div>
                               <div className="flex gap-3">
                                  <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-700">2</div>
                                  <div>
                                    <h5 className="font-semibold text-slate-200">Create Script</h5>
                                    <p className="text-xs text-slate-500 mt-1">Create a file named <code>agent.js</code> and paste the source code.</p>
                                    <code className="block bg-black/40 p-1.5 rounded mt-1.5 text-xs text-slate-400 font-mono border border-slate-800">
                                      nano agent.js
                                    </code>
                                  </div>
                               </div>
                               <div className="flex gap-3">
                                  <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 border border-slate-700">3</div>
                                  <div>
                                    <h5 className="font-semibold text-slate-200">Run Agent</h5>
                                    <p className="text-xs text-slate-500 mt-1">Run the script. To keep it running in background, use <code>nohup</code>.</p>
                                    <code className="block bg-black/40 p-1.5 rounded mt-1.5 text-xs text-slate-400 font-mono border border-slate-800">
                                      nohup node agent.js &gt; agent.log 2&gt;&1 &
                                    </code>
                                  </div>
                               </div>
                               <div className="p-3 bg-blue-900/20 border border-blue-500/20 rounded-lg flex gap-2 items-start mt-2">
                                  <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5" />
                                  <p className="text-xs text-blue-200/80">Make sure port <strong>8080</strong> (or your custom port) is allowed in your server's firewall (AWS Security Group / iptables).</p>
                               </div>
                            </div>
                          )}
                       </div>
                    </div>
                  )}
                  
                  {selectedServer.connectionType !== 'HTTP_AGENT' && (
                      <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-lg text-xs text-amber-500/80">
                          <strong>Note:</strong> Browsers cannot directly establish {selectedServer.connectionType === 'SSH_SIM' ? 'SSH' : 'SNMP'} connections. This mode will use simulated data for demonstration purposes.
                      </div>
                  )}

                </div>

                {/* Connection Test */}
                <div className="flex justify-between items-center pt-2">
                   <div className="flex items-center gap-3">
                      <button 
                        onClick={handleTestConnection}
                        disabled={isTestLoading}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 rounded-lg text-xs font-medium text-slate-200 transition-all flex items-center gap-2 disabled:opacity-50"
                      >
                        {isTestLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {selectedServer.connectionType === 'HTTP_AGENT' ? `Fetch http://${selectedServer.ip}:${selectedServer.port}/stats` : 'Test Connection'}
                      </button>
                      
                      {testStatus === 'success' && (
                        <span className="text-emerald-400 text-xs flex items-center gap-1.5 animate-in fade-in duration-300">
                          <Check className="w-3.5 h-3.5" /> Agent Online
                        </span>
                      )}
                      
                       {testStatus === 'failed' && (
                        <span className="text-rose-400 text-xs flex items-center gap-1.5 animate-in fade-in duration-300">
                          <X className="w-3.5 h-3.5" /> Connection Failed (Check IP/Firewall)
                        </span>
                      )}
                   </div>
                </div>

              </div>
            ) : (
               <div className="h-full flex flex-col items-center justify-center text-slate-500">
                  <Server className="w-16 h-16 mb-4 opacity-10" />
                  <p>Select a server to configure</p>
               </div>
            )}
          </div>

          <div className="p-6 border-t border-slate-700/50 bg-slate-900/30 flex justify-end gap-3">
            <button 
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={() => onSave(localServers)}
              className="px-6 py-2.5 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save & Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};