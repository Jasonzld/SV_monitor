import React from 'react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';
import { ServerData, ServerStatus } from '../types';
import { ResourceGauge } from './ResourceGauge';
import { Activity, Server, Database, Cpu, Wifi, Thermometer } from 'lucide-react';

interface ServerCardProps {
  data: ServerData;
}

export const ServerCard: React.FC<ServerCardProps> = ({ data }) => {
  const getStatusColor = (status: ServerStatus) => {
    switch (status) {
      case ServerStatus.ONLINE: return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
      case ServerStatus.WARNING: return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
      case ServerStatus.CRITICAL: return 'text-rose-400 border-rose-500/30 bg-rose-500/10 animate-pulse';
      case ServerStatus.OFFLINE: return 'text-slate-500 border-slate-700 bg-slate-800/50';
    }
  };

  const getStatusDot = (status: ServerStatus) => {
    switch (status) {
      case ServerStatus.ONLINE: return 'bg-emerald-500 shadow-[0_0_8px_#10b981]';
      case ServerStatus.WARNING: return 'bg-amber-500 shadow-[0_0_8px_#f59e0b]';
      case ServerStatus.CRITICAL: return 'bg-rose-500 shadow-[0_0_8px_#f43f5e]';
      default: return 'bg-slate-500';
    }
  };

  return (
    <div className="relative group overflow-hidden rounded-xl border border-slate-800 bg-slate-900/80 backdrop-blur-md p-5 transition-all duration-300 hover:border-slate-700 hover:shadow-xl hover:shadow-slate-900/50">
      
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border bg-opacity-20 ${data.status === ServerStatus.ONLINE ? 'bg-blue-500/10 border-blue-500/20' : 'bg-slate-800 border-slate-700'}`}>
            <Server className="w-5 h-5 text-slate-300" />
          </div>
          <div>
            <h3 className="text-slate-100 font-semibold tracking-wide text-sm">{data.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${getStatusDot(data.status)}`}></span>
              <span className="text-[10px] text-slate-400 uppercase font-mono">{data.ip}</span>
            </div>
          </div>
        </div>
        <div className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider border ${getStatusColor(data.status)}`}>
          {data.status}
        </div>
      </div>

      {/* Main Metrics */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 mb-6">
        <ResourceGauge label="CPU Load" value={data.cpuLoad} color="blue" />
        <ResourceGauge label="Memory" value={data.memoryUsage} color="purple" />
        <ResourceGauge label="Storage" value={data.diskUsage} color="emerald" />
        
        <div className="flex flex-col gap-1 w-full">
           <div className="flex justify-between items-end text-xs mb-1">
            <span className="text-slate-400 font-medium tracking-wider uppercase">Temp</span>
            <span className={`font-mono font-bold ${data.temperature > 75 ? 'text-rose-400' : 'text-slate-200'}`}>
              {data.temperature}°C
            </span>
          </div>
          <div className="flex items-center gap-1 h-2">
             <Thermometer className="w-3 h-3 text-slate-500" />
             <div className="h-1 flex-1 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full ${data.temperature > 80 ? 'bg-rose-500' : 'bg-amber-500'}`} 
                  style={{ width: `${Math.min(100, (data.temperature / 100) * 100)}%` }} 
                />
             </div>
          </div>
        </div>
      </div>

      {/* Traffic Mini Chart */}
      <div className="border-t border-slate-800/50 pt-4">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Wifi className="w-3 h-3" />
            <span>Net I/O</span>
          </div>
          <div className="text-[10px] font-mono text-slate-500">
             <span className="text-emerald-400">↓{data.dailyTrafficIn.toFixed(1)}GB</span>
             <span className="mx-1">/</span>
             <span className="text-blue-400">↑{data.dailyTrafficOut.toFixed(1)}GB</span>
          </div>
        </div>
        <div className="h-16 w-full -ml-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.trafficHistory}>
              <defs>
                <linearGradient id={`gradientTraffic-${data.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <YAxis hide domain={[0, 'auto']} />
              <Area 
                type="monotone" 
                dataKey="inbound" 
                stroke="#10b981" 
                strokeWidth={1.5}
                fill="url(#gradientTraffic)" 
                fillOpacity={0}
                isAnimationActive={false}
              />
               <Area 
                type="monotone" 
                dataKey="outbound" 
                stroke="#3b82f6" 
                strokeWidth={1.5}
                fill={`url(#gradientTraffic-${data.id})`} 
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};