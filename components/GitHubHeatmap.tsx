import React, { useMemo } from 'react';
import { useTaskStore } from '../store/useTaskStore';

export const GitHubHeatmap: React.FC = () => {
    const tasks = useTaskStore(state => state.tasks);

    const heatmapData = useMemo(() => {
        const daysToShow = 140; // Approx 20 weeks
        const today = new Date();
        const data = [];

        // Optimize: Create a counts map first O(N)
        const countsMap: Record<string, number> = {};
        tasks.forEach(t => {
            const d = new Date(t.timestamp).toISOString().split('T')[0];
            countsMap[d] = (countsMap[d] || 0) + 1;
        });

        for (let i = daysToShow; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            data.push({ date: dateStr, count: countsMap[dateStr] || 0 });
        }
        return data;
    }, [tasks]);

    const getColor = (count: number) => {
        if (count === 0) return 'bg-slate-800/40';
        if (count <= 2) return 'bg-indigo-500/20';
        if (count <= 5) return 'bg-indigo-500/40';
        if (count <= 8) return 'bg-indigo-500/70';
        return 'bg-indigo-500';
    };

    return (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-white font-bold">Activity Heatmap</h3>
                    <p className="text-slate-500 text-xs">Your consistency over the last 20 weeks</p>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                    <span>Less</span>
                    <div className="w-2.5 h-2.5 rounded-sm bg-slate-800/40" />
                    <div className="w-2.5 h-2.5 rounded-sm bg-indigo-500/20" />
                    <div className="w-2.5 h-2.5 rounded-sm bg-indigo-500/40" />
                    <div className="w-2.5 h-2.5 rounded-sm bg-indigo-500/70" />
                    <div className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                    <span>More</span>
                </div>
            </div>

            <div className="flex flex-wrap gap-1 md:gap-1.5 justify-start">
                {heatmapData.map((day) => (
                    <div
                        key={day.date}
                        className={`w-3 h-3 md:w-4 md:h-4 rounded-[2px] cursor-help transition-all hover:scale-125 hover:z-10 ${getColor(day.count)}`}
                        title={`${day.date}: ${day.count} tasks logged`}
                    />
                ))}
            </div>
        </div>
    );
};
