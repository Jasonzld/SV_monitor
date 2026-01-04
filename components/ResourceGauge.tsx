import React from 'react';

interface ResourceGaugeProps {
  label: string;
  value: number;
  unit?: string;
  color?: 'blue' | 'purple' | 'emerald' | 'rose' | 'amber';
}

export const ResourceGauge: React.FC<ResourceGaugeProps> = ({ 
  label, 
  value, 
  unit = '%',
  color = 'blue' 
}) => {
  
  const getColorClasses = (c: string) => {
    switch (c) {
      case 'purple': return 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]';
      case 'emerald': return 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]';
      case 'rose': return 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]';
      case 'amber': return 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]';
      default: return 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]';
    }
  };

  const getTrackColor = (c: string) => {
    switch(c) {
        case 'purple': return 'bg-purple-900/30';
        case 'emerald': return 'bg-emerald-900/30';
        case 'rose': return 'bg-rose-900/30';
        case 'amber': return 'bg-amber-900/30';
        default: return 'bg-blue-900/30';
    }
  }

  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex justify-between items-end text-xs mb-1">
        <span className="text-slate-400 font-medium tracking-wider uppercase">{label}</span>
        <span className={`font-mono font-bold ${value > 90 ? 'text-rose-400' : 'text-slate-200'}`}>
          {value.toFixed(1)}{unit}
        </span>
      </div>
      <div className={`h-2 w-full rounded-full overflow-hidden ${getTrackColor(color)}`}>
        <div 
          className={`h-full rounded-full transition-all duration-500 ease-out ${getColorClasses(value > 90 ? 'rose' : color)}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
};