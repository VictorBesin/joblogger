import React, { useState, useEffect, useRef } from 'react';
import { Timer, AlertCircle, Tag, CheckSquare, StopCircle, PlayCircle, Pipette, Box, UserMinus, Expand, Shapes, Clock, Plus, Search } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';
import { useConfigStore } from '../store/useConfigStore';
import { usePersistedState } from '../hooks/usePersistedState';

const ICON_MAP: Record<string, React.ElementType> = {
  Tag, CheckSquare, Pipette, Box, UserMinus, Expand, Shapes, Clock, Plus, Search
};

export const TaskInput: React.FC = () => {
  const addTask = useTaskStore(state => state.addTask);
  const taskTypes = useConfigStore(state => state.taskTypes);

  const [activeTask, setActiveTask] = usePersistedState<string | null>('joblogger_active_task', null);
  const [startTime, setStartTime] = usePersistedState<number | null>('joblogger_task_start_time', null);

  const calculateElapsed = () => {
    if (startTime) {
      return Math.floor((Date.now() - startTime) / 1000);
    }
    return 0;
  };

  const [elapsed, setElapsed] = useState(calculateElapsed);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeTask && startTime) {
      setElapsed(calculateElapsed());
      intervalRef.current = window.setInterval(() => {
        setElapsed(calculateElapsed());
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setElapsed(0);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeTask, startTime]);

  const handleToggle = (taskName: string) => {
    if (activeTask === taskName) {
      addTask(taskName, elapsed);
      setActiveTask(null);
      setStartTime(null);
      setElapsed(0);
    } else if (activeTask === null) {
      setActiveTask(taskName);
      setStartTime(Date.now());
      setElapsed(0);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const activeTaskConfig = taskTypes.find(t => t.name === activeTask);
  const currentTarget = activeTaskConfig ? activeTaskConfig.targetSeconds : 0;
  const isOverTime = activeTask ? elapsed > currentTarget : false;
  const targetLabel = activeTaskConfig ? `${Math.floor(activeTaskConfig.targetSeconds / 60)}m 00s` : '';

  const getButtonStyles = (taskName: string, theme: string) => {
    const isActive = activeTask === taskName;
    const isDisabled = activeTask !== null && activeTask !== taskName;
    let classes = "relative p-6 rounded-2xl border transition-all duration-200 group flex flex-col items-center text-center ";

    if (isActive) {
      const activeMap: Record<string, string> = {
        indigo: 'bg-indigo-600 border-indigo-500 text-white shadow-xl translate-y-[-2px]',
        emerald: 'bg-emerald-600 border-emerald-500 text-white shadow-xl translate-y-[-2px]',
        pink: 'bg-pink-600 border-pink-500 text-white shadow-xl translate-y-[-2px]',
        amber: 'bg-amber-600 border-amber-500 text-white shadow-xl translate-y-[-2px]',
        rose: 'bg-rose-600 border-rose-500 text-white shadow-xl translate-y-[-2px]',
        sky: 'bg-sky-600 border-sky-500 text-white shadow-xl translate-y-[-2px]',
        teal: 'bg-teal-600 border-teal-500 text-white shadow-xl translate-y-[-2px]',
        slate: 'bg-slate-600 border-slate-500 text-white shadow-xl translate-y-[-2px]',
      };
      classes += activeMap[theme] || activeMap['indigo'];
    } else if (isDisabled) {
      classes += 'bg-slate-900 border-slate-800 text-slate-600 opacity-40 cursor-not-allowed';
    } else {
      const hoverMap: Record<string, string> = {
        indigo: 'hover:border-indigo-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-indigo-500/5',
        emerald: 'hover:border-emerald-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-emerald-500/5',
        pink: 'hover:border-pink-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-pink-500/5',
        amber: 'hover:border-amber-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-amber-500/5',
        rose: 'hover:border-rose-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-rose-500/5',
        sky: 'hover:border-sky-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-sky-500/5',
        teal: 'hover:border-teal-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-teal-500/5',
        slate: 'hover:border-slate-500/50 hover:bg-slate-800 hover:shadow-lg hover:shadow-slate-500/5',
      };
      classes += `bg-slate-900 border-slate-800 text-slate-300 ${hoverMap[theme] || hoverMap['indigo']}`;
    }
    return classes;
  };

  const getIconStyles = (taskName: string, theme: string) => {
    const isActive = activeTask === taskName;
    const base = "mb-4 p-3 rounded-full transition-transform ";
    if (isActive) return base + "bg-white/20";
    const colorMap: Record<string, string> = {
      indigo: 'bg-indigo-500/10 text-indigo-400 group-hover:scale-110',
      emerald: 'bg-emerald-500/10 text-emerald-400 group-hover:scale-110',
      pink: 'bg-pink-500/10 text-pink-400 group-hover:scale-110',
      amber: 'bg-amber-500/10 text-amber-400 group-hover:scale-110',
      rose: 'bg-rose-500/10 text-rose-400 group-hover:scale-110',
      sky: 'bg-sky-500/10 text-sky-400 group-hover:scale-110',
      teal: 'bg-teal-500/10 text-teal-400 group-hover:scale-110',
      slate: 'bg-slate-500/10 text-slate-400 group-hover:scale-110',
    };
    return base + (colorMap[theme] || colorMap['indigo']);
  };

  const getButtonLabelStyles = (taskName: string, theme: string) => {
    const isActive = activeTask === taskName;
    const base = "mt-auto flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wide transition-colors ";
    if (isActive) {
      const textMap: Record<string, string> = {
        indigo: 'bg-white text-indigo-600',
        emerald: 'bg-white text-emerald-600',
        pink: 'bg-white text-pink-600',
        amber: 'bg-white text-amber-600',
        rose: 'bg-white text-rose-600',
        sky: 'bg-white text-sky-600',
        teal: 'bg-white text-teal-600',
        slate: 'bg-white text-slate-600',
      };
      return base + (textMap[theme] || textMap['indigo']);
    }
    const hoverMap: Record<string, string> = {
      indigo: 'bg-slate-800 text-slate-400 group-hover:bg-indigo-500/10 group-hover:text-indigo-400',
      emerald: 'bg-slate-800 text-slate-400 group-hover:bg-emerald-500/10 group-hover:text-emerald-400',
      pink: 'bg-slate-800 text-slate-400 group-hover:bg-pink-500/10 group-hover:text-pink-400',
      amber: 'bg-slate-800 text-slate-400 group-hover:bg-amber-500/10 group-hover:text-amber-400',
      rose: 'bg-slate-800 text-slate-400 group-hover:bg-rose-500/10 group-hover:text-rose-400',
      sky: 'bg-slate-800 text-slate-400 group-hover:bg-sky-500/10 group-hover:text-sky-400',
      teal: 'bg-slate-800 text-slate-400 group-hover:bg-teal-500/10 group-hover:text-teal-400',
      slate: 'bg-slate-800 text-slate-400 group-hover:bg-slate-500/10 group-hover:text-slate-400',
    };
    return base + (hoverMap[theme] || hoverMap['indigo']);
  };

  return (
    <div className="space-y-6">
      {activeTask && (
        <div className={`rounded-2xl p-8 border border-slate-700/50 bg-slate-900/50 backdrop-blur-sm shadow-xl transition-all duration-500 flex flex-col items-center justify-center relative overflow-hidden`}>
          {isOverTime && (
            <div className="absolute inset-x-0 top-0 bg-amber-500/10 h-1" />
          )}
          <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-2">
            <Timer className="w-3 h-3" /> Current Task
          </div>
          <div className={`text-6xl font-mono font-black tracking-tighter tabular-nums mb-2 ${isOverTime ? 'text-amber-400' : 'text-white'}`}>
            {formatTime(elapsed)}
          </div>
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <span>{activeTask}</span>
            {isOverTime && (
              <span className="flex items-center gap-1 text-amber-500 text-xs font-bold bg-amber-500/10 px-2 py-1 rounded">
                <AlertCircle className="w-3 h-3" /> Over {targetLabel}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-6">
        {taskTypes.map((config) => {
          const Icon = ICON_MAP[config.icon] || Tag;
          return (
            <button
              key={config.id}
              onClick={() => handleToggle(config.name)}
              disabled={activeTask !== null && activeTask !== config.name}
              className={getButtonStyles(config.name, config.colorTheme)}
            >
              <div className={getIconStyles(config.name, config.colorTheme)}>
                <Icon className="w-6 h-6" />
              </div>
              <span className="font-bold text-base mb-1">{config.name}</span>
              <span className="text-xs font-mono opacity-60 mb-6">Target: {Math.floor(config.targetSeconds / 60)}m 00s</span>
              <div className={getButtonLabelStyles(config.name, config.colorTheme)}>
                {activeTask === config.name ? <StopCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                {activeTask === config.name ? "Stop" : "Start"}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
