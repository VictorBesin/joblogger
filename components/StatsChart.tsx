import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid, ReferenceLine } from 'recharts';
import { Task } from '../types';
import { useTaskStore } from '../store/useTaskStore';
import { useConfigStore } from '../store/useConfigStore';
import { BarChart2, Clock } from 'lucide-react';

export const StatsChart: React.FC = () => {
  const tasks = useTaskStore(state => state.tasks);
  const taskTypes = useConfigStore(state => state.taskTypes);

  const [chartMode, setChartMode] = useState<'volume' | 'aht'>('volume');
  const [timeRange, setTimeRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const { chartData, stats } = useMemo(() => {
    const data: any[] = [];
    const now = new Date();

    const processTasks = (filteredTasks: Task[], label: string, key: string) => {
      const result: any = {
        date: label,
        fullDate: key,
      };

      taskTypes.forEach(type => {
        const typeTasks = filteredTasks.filter(t => t.title === type.name);
        const totalDuration = typeTasks.reduce((acc, t) => acc + t.duration, 0);
        const avgMins = typeTasks.length > 0 ? (totalDuration / typeTasks.length) / 60 : 0;

        result[`${type.name}Volume`] = typeTasks.length;
        result[`${type.name}AHT`] = Math.round(avgMins * 10) / 10;
      });

      return result;
    };

    if (timeRange === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayTasks = tasks.filter(t => new Date(t.timestamp).toISOString().split('T')[0] === dateStr);
        data.push(processTasks(dayTasks, d.toLocaleDateString('en-US', { weekday: 'short' }), dateStr));
      }
    } else if (timeRange === 'weekly') {
      for (let i = 3; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - (i * 7));
        const day = d.getDay();
        const diff = d.getDate() - day;
        const weekStart = new Date(d.setDate(diff));
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        const weekTasks = tasks.filter(t => t.timestamp >= weekStart.getTime() && t.timestamp <= weekEnd.getTime());
        const label = `Wk ${weekStart.getDate()}/${weekStart.getMonth() + 1}`;
        data.push(processTasks(weekTasks, label, weekStart.toISOString()));
      }
      data.reverse();
    } else if (timeRange === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
        const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
        const monthTasks = tasks.filter(t => t.timestamp >= monthStart.getTime() && t.timestamp <= monthEnd.getTime());
        const label = d.toLocaleDateString('en-US', { month: 'short' });
        data.push(processTasks(monthTasks, label, monthStart.toISOString()));
      }
    }

    const totalDurationSeconds = tasks.reduce((acc, t) => acc + t.duration, 0);
    const uniqueDays = new Set(tasks.map(t => new Date(t.timestamp).toISOString().split('T')[0]));
    const dayCount = uniqueDays.size || 1;
    const uniqueWeeks = new Set(tasks.map(t => {
      const d = new Date(t.timestamp);
      const onejan = new Date(d.getFullYear(), 0, 1);
      const week = Math.ceil((((d.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
      return `${d.getFullYear()}-W${week}`;
    }));
    const weekCount = uniqueWeeks.size || 1;
    const uniqueMonths = new Set(tasks.map(t => {
      const d = new Date(t.timestamp);
      return `${d.getFullYear()}-${d.getMonth()}`;
    }));
    const monthCount = uniqueMonths.size || 1;

    return {
      chartData: data,
      stats: {
        totalTime: totalDurationSeconds,
        dailyAvg: totalDurationSeconds / dayCount,
        weeklyAvg: totalDurationSeconds / weekCount,
        monthlyAvg: totalDurationSeconds / monthCount
      }
    };
  }, [tasks, timeRange, taskTypes]);

  const formatDurationSimple = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const colorMap: Record<string, string> = {
    indigo: '#6366f1',
    emerald: '#10b981',
    pink: '#ec4899',
    amber: '#d97706',
    rose: '#e11d48',
    sky: '#0ea5e9',
    teal: '#14b8a6',
    slate: '#64748b'
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-6 py-4 border-b border-slate-800/50 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
            {chartMode === 'volume' ? <BarChart2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div><h3 className="text-sm font-bold text-white">Analytics View</h3><p className="text-xs text-slate-500 font-medium capitalize">{timeRange} Performance</p></div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            {(['daily', 'weekly', 'monthly'] as const).map((range) => (
              <button key={range} onClick={() => setTimeRange(range)} className={`px-3 py-1.5 rounded text-xs font-bold transition-all capitalize whitespace-nowrap ${timeRange === range ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-white'}`}>{range}</button>
            ))}
          </div>
          <div className="h-6 w-px bg-slate-800 hidden sm:block"></div>
          <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
            <button onClick={() => setChartMode('volume')} className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${chartMode === 'volume' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>Volume</button>
            <button onClick={() => setChartMode('aht')} className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${chartMode === 'aht' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>AHT</button>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-[250px] w-full p-4 relative">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => chartMode === 'aht' ? `${val}m` : val} />
            <Tooltip cursor={{ fill: '#1e293b', opacity: 0.4 }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '20px' }} />
            {chartMode === 'volume' ? (
              <>
                {taskTypes.map(type => (
                  <Bar key={type.id} name={type.name} dataKey={`${type.name}Volume`} stackId="a" fill={colorMap[type.colorTheme] || colorMap['indigo']} />
                ))}
              </>
            ) : (
              <>
                {taskTypes.map(type => (
                  <Bar key={type.id} name={type.name} dataKey={`${type.name}AHT`} fill={colorMap[type.colorTheme] || colorMap['indigo']} />
                ))}
              </>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 border-t border-slate-800/50 bg-slate-900/30 divide-x divide-slate-800/50">
        <div className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Total Handling Time</span>
          <span className="text-lg font-mono font-bold text-white">{formatDurationSimple(stats.totalTime)}</span>
        </div>
        <div className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Daily Average</span>
          <span className="text-lg font-mono font-bold text-indigo-300">{formatDurationSimple(stats.dailyAvg)}</span>
        </div>
        <div className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Weekly Average</span>
          <span className="text-lg font-mono font-bold text-emerald-300">{formatDurationSimple(stats.weeklyAvg)}</span>
        </div>
        <div className="p-4 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Monthly Average</span>
          <span className="text-lg font-mono font-bold text-amber-300">{formatDurationSimple(stats.monthlyAvg)}</span>
        </div>
      </div>
    </div>
  );
};
