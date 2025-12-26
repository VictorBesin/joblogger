import React, { useState, useMemo } from 'react';
import { ShiftLog } from '../types';
import { useShiftStore } from '../store/useShiftStore';
import { Calendar, Briefcase, Coffee, Utensils, Clock, List, LayoutList, Edit2, Trash2, X, Save, PieChart as PieIcon } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Card } from './Card';

type ViewMode = 'daily' | 'weekly' | 'monthly';
type DisplayType = 'summary' | 'detailed';

export const ShiftAnalytics: React.FC = () => {
  const { shiftLogs: logs, updateShiftLog, deleteShiftLog } = useShiftStore();
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [displayType, setDisplayType] = useState<DisplayType>('summary');

  const [editingLog, setEditingLog] = useState<ShiftLog | null>(null);
  const [editHours, setEditHours] = useState(0);
  const [editMinutes, setEditMinutes] = useState(0);
  const [editSeconds, setEditSeconds] = useState(0);

  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
  };

  const handleEditClick = (log: ShiftLog) => {
    const h = Math.floor(log.duration / 3600);
    const m = Math.floor((log.duration % 3600) / 60);
    const s = log.duration % 60;
    setEditHours(h);
    setEditMinutes(m);
    setEditSeconds(s);
    setEditingLog(log);
  };

  const handleSaveEdit = () => {
    if (editingLog) {
      const totalSeconds = (editHours * 3600) + (editMinutes * 60) + editSeconds;
      updateShiftLog(editingLog.id, { duration: totalSeconds, endTime: editingLog.startTime + (totalSeconds * 1000) });
      setEditingLog(null);
    }
  };

  const groupedData = useMemo(() => {
    const groups: Record<string, { label: string; dateObj: Date; work: number; lunch: number; breakTime: number; }> = {};
    logs.forEach(log => {
      const date = new Date(log.startTime);
      let key = '';
      let label = '';
      if (viewMode === 'daily') {
        key = date.toISOString().split('T')[0];
        label = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      } else if (viewMode === 'weekly') {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day;
        const weekStart = new Date(d.setDate(diff));
        weekStart.setHours(0, 0, 0, 0);
        key = weekStart.toISOString();
        label = `Week of ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      } else if (viewMode === 'monthly') {
        key = `${date.getFullYear()}-${date.getMonth()}`;
        label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      }
      if (!groups[key]) {
        groups[key] = { label, dateObj: viewMode === 'daily' ? date : new Date(key), work: 0, lunch: 0, breakTime: 0 };
      }
      if (log.category === 'Work') groups[key].work += log.duration;
      else if (log.category === 'Lunch') groups[key].lunch += log.duration;
      else groups[key].breakTime += log.duration;
    });
    return Object.values(groups).sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
  }, [logs, viewMode]);

  const pieData = useMemo(() => {
    const totals = { work: 0, lunch: 0, breakTime: 0 };
    groupedData.forEach(row => {
      totals.work += row.work;
      totals.lunch += row.lunch;
      totals.breakTime += row.breakTime;
    });

    return [
      { name: 'Work', value: totals.work, color: '#6366f1' },
      { name: 'Lunch', value: totals.lunch, color: '#10b981' },
      { name: 'Breaks', value: totals.breakTime, color: '#f59e0b' }
    ].filter(d => d.value > 0);
  }, [groupedData]);

  const sortedLogs = useMemo(() => [...logs].sort((a, b) => b.startTime - a.startTime), [logs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 w-full md:w-fit">
          {(['daily', 'weekly', 'monthly'] as ViewMode[]).map((mode) => (
            <button key={mode} onClick={() => { setViewMode(mode); if (displayType === 'detailed') setDisplayType('summary'); }} className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-medium capitalize transition-all ${viewMode === mode ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}>{mode}</button>
          ))}
        </div>
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 w-full md:w-fit">
          <button onClick={() => setDisplayType('summary')} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${displayType === 'summary' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><LayoutList className="w-4 h-4" /> Summary</button>
          <button onClick={() => setDisplayType('detailed')} className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${displayType === 'detailed' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><List className="w-4 h-4" /> Detailed Records</button>
        </div>
      </div>

      {displayType === 'summary' && pieData.length > 0 && (
        <Card className="bg-slate-900/50 border-slate-800">
          <div className="flex flex-col md:flex-row items-center gap-8 py-4">
            <div className="w-full md:w-1/2 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value: number) => formatDuration(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full md:w-1/2 grid grid-cols-1 gap-4">
              <h3 className="text-xl font-black text-white flex items-center gap-2 mb-2">
                <PieIcon className="w-5 h-5 text-indigo-500" /> Time Distribution
              </h3>
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-3 bg-slate-950/50 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm font-bold text-slate-300">{item.name}</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-white">{formatDuration(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl min-h-[400px]">
        <div className="overflow-x-auto">
          {displayType === 'summary' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/50 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                  <th className="p-4 font-semibold">Period</th>
                  <th className="p-4 font-semibold text-indigo-400"><div className="flex items-center gap-2"><Briefcase className="w-4 h-4" /> Work</div></th>
                  <th className="p-4 font-semibold text-emerald-400"><div className="flex items-center gap-2"><Utensils className="w-4 h-4" /> Lunch</div></th>
                  <th className="p-4 font-semibold text-amber-400"><div className="flex items-center gap-2"><Coffee className="w-4 h-4" /> Breaks</div></th>
                  <th className="p-4 font-semibold text-slate-200"><div className="flex items-center gap-2"><Clock className="w-4 h-4" /> Total Shift</div></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {groupedData.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500 italic">No records found. Start tracking!</td></tr>
                ) : (
                  groupedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-medium text-slate-200 whitespace-nowrap"><div className="flex items-center gap-3"><Calendar className="w-4 h-4 text-slate-500" />{row.label}</div></td>
                      <td className="p-4 text-indigo-300 font-mono"><span className="bg-indigo-500/10 px-2 py-1 rounded">{formatDuration(row.work)}</span></td>
                      <td className="p-4 text-emerald-300 font-mono"><span className="bg-emerald-500/10 px-2 py-1 rounded">{formatDuration(row.lunch)}</span></td>
                      <td className="p-4 text-amber-300 font-mono"><span className="bg-amber-500/10 px-2 py-1 rounded">{formatDuration(row.breakTime)}</span></td>
                      <td className="p-4 text-white font-mono font-bold">{formatDuration(row.work + row.lunch + row.breakTime)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
          {displayType === 'detailed' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/50 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
                  <th className="p-4 font-semibold">Date & Time</th>
                  <th className="p-4 font-semibold">Category</th>
                  <th className="p-4 font-semibold">Label</th>
                  <th className="p-4 font-semibold">Recorded Duration</th>
                  <th className="p-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {sortedLogs.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500 italic">No detailed logs.</td></tr>
                ) : (
                  sortedLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30 transition-colors group">
                      <td className="p-4 text-slate-300 whitespace-nowrap">
                        <div className="font-bold text-sm">{new Date(log.startTime).toLocaleDateString()}</div>
                        <div className="text-xs text-slate-500 font-mono">{new Date(log.startTime).toLocaleTimeString()} - {new Date(log.endTime).toLocaleTimeString()}</div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wide ${log.category === 'Work' ? 'bg-indigo-500/10 text-indigo-400' : log.category === 'Lunch' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                          {log.category === 'Work' ? <Briefcase className="w-3 h-3" /> : log.category === 'Lunch' ? <Utensils className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                          {log.category}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-400">{log.label}</td>
                      <td className="p-4 font-mono text-white font-bold">{formatDuration(log.duration)}</td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEditClick(log)} className="p-2 bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => { if (window.confirm('Delete this log?')) deleteShiftLog(log.id) }} className="p-2 bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {editingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2"><Edit2 className="w-5 h-5 text-indigo-500" /> Edit Log Duration</h3>
              <button onClick={() => setEditingLog(null)} className="text-slate-500 hover:text-white transition-colors"><X className="w-6 h-6" /></button>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Hours</label>
                <input type="number" min="0" value={editHours} onChange={(e) => setEditHours(parseInt(e.target.value) || 0)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Minutes</label>
                <input type="number" min="0" max="59" value={editMinutes} onChange={(e) => setEditMinutes(parseInt(e.target.value) || 0)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Seconds</label>
                <input type="number" min="0" max="59" value={editSeconds} onChange={(e) => setEditSeconds(parseInt(e.target.value) || 0)} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>
            <button onClick={handleSaveEdit} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"><Save className="w-5 h-5" /> Save Changes</button>
          </div>
        </div>
      )}
    </div>
  );
};