import React, { useState, useMemo, useEffect } from 'react';
import { Sparkles, Brain, Lightbulb, TrendingUp, Info } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import { useConfigStore } from '../store/useConfigStore';
import { getProductivityInsight } from '../services/geminiService';
import { AiInsightResponse } from '../types';

export const AiInsight: React.FC = () => {
  const tasks = useTaskStore(state => state.tasks);
  const taskTypes = useConfigStore(state => state.taskTypes);
  const [isGenerating, setIsGenerating] = useState(false);
  const [insight, setInsight] = useState<AiInsightResponse | null>(null);

  const todayTasks = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return tasks.filter(task => new Date(task.timestamp).toISOString().split('T')[0] === today);
  }, [tasks]);

  const fetchInsight = async () => {
    if (todayTasks.length === 0) {
      setInsight(null);
      return;
    }

    setIsGenerating(true);
    try {
      const result = await getProductivityInsight(todayTasks, taskTypes);
      if (result) setInsight(result);
    } catch (error) {
      console.error("AI Insight Error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    fetchInsight();
  }, [todayTasks.length]); // Refresh insight when task count changes

  if (!insight && !isGenerating) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center">
        <p className="text-slate-500 text-xs italic">Log your first task today to get productivity insights!</p>
      </div>
    );
  }

  // If generating but no old insight, show a small loader
  if (isGenerating && !insight) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex items-center justify-center gap-3">
        <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
        <span className="text-indigo-300 text-xs font-bold uppercase tracking-wider">AI Analysis in progress...</span>
      </div>
    );
  }

  return (
    <div className="relative group overflow-hidden bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl transition-all hover:border-indigo-500/30">
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.07] transition-opacity">
        <Brain className="w-32 h-32 text-indigo-400" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest">Efficiency AI</h3>
        </div>

        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="mt-1">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-slate-200 font-bold text-sm mb-1">Morning Productivity Spark</p>
              <p className="text-slate-400 text-xs leading-relaxed">{insight.summary}</p>
            </div>
          </div>

          <div className="flex gap-4 p-4 bg-indigo-500/5 rounded-2xl border border-indigo-500/10">
            <div className="mt-0.5">
              <Lightbulb className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <p className="text-white font-bold text-[11px] uppercase tracking-wide mb-1">Smart Recommendation</p>
              <p className="text-slate-400 text-xs leading-relaxed italic">"{insight.tip}"</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold">
            <Info className="w-3 h-3" /> Real-time Analysis
          </div>
          <button
            disabled={isGenerating}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded-lg transition-colors"
          >
            {isGenerating ? "Analyzing..." : "Refresh Insights"}
          </button>
        </div>
      </div>
    </div>
  );
};
