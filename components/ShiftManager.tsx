import React, { useState, useEffect, useRef } from 'react';
import { Clock, Coffee, Utensils, Play, Square, Save, RotateCcw, Briefcase } from 'lucide-react';
import { useShiftStore } from '../store/useShiftStore';
import { useConfigStore } from '../store/useConfigStore';
import { usePersistedState } from '../hooks/usePersistedState';

const ICON_MAP: Record<string, React.ElementType> = {
  Clock, Coffee, Utensils, Play, Square, Save, RotateCcw, Briefcase
};

export const ShiftManager: React.FC = () => {
  const {
    activeShiftStart, activeBreak,
    startShift, endShift, startBreak, endBreak
  } = useShiftStore();
  const shiftCategories = useConfigStore(state => state.shiftCategories);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [elapsedShift, setElapsedShift] = useState(0);
  const [elapsedBreak, setElapsedBreak] = useState(0);
  const [showEndPrompt, setShowEndPrompt] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const activeCategory = activeBreak ? shiftCategories.find(s => s.id === activeBreak.categoryId) : null;
  const workCategory = shiftCategories.find(s => s.type === 'Work') || shiftCategories[0];

  useEffect(() => {
    intervalRef.current = window.setInterval(() => {
      const now = Date.now();
      setCurrentTime(new Date());
      if (activeShiftStart) {
        setElapsedShift(Math.floor((now - activeShiftStart) / 1000));
      } else {
        setElapsedShift(0);
      }
      if (activeBreak) {
        setElapsedBreak(Math.floor((now - activeBreak.startTime) / 1000));
      } else {
        setElapsedBreak(0);
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeShiftStart, activeBreak]);

  const handleStartShift = () => {
    startShift();
    setShowEndPrompt(false);
  };

  const handleEndShiftClick = () => setShowEndPrompt(true);

  const confirmEndShift = () => {
    if (activeShiftStart) {
      endShift(elapsedShift, 'Work', workCategory.name);
      setShowEndPrompt(false);
    }
  };

  const cancelEndShift = () => setShowEndPrompt(false);

  const handleStartBreak = (categoryId: string) => {
    if (!activeShiftStart) return;
    startBreak(categoryId);
  };

  const handleResumeShift = () => {
    if (activeBreak && activeCategory) {
      endBreak(elapsedBreak, activeCategory.type, activeCategory.name);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (showEndPrompt) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl animate-in fade-in zoom-in duration-200">
        <h3 className="text-2xl font-bold text-white mb-6">End Shift & Log Hours?</h3>
        <div className="text-center mb-8">
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Final Duration</p>
          <p className="text-6xl font-mono font-black text-white tracking-tighter tabular-nums">
            {formatTime(elapsedShift)}
          </p>
        </div>
        <div className="flex gap-4 w-full max-w-sm">
          <button onClick={cancelEndShift} className="flex-1 px-6 py-4 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-800 font-bold transition-all">Resume</button>
          <button onClick={confirmEndShift} className="flex-1 px-6 py-4 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 font-bold shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2">
            <Save className="w-5 h-5" /> Log & Finish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`relative rounded-3xl p-8 border-2 transition-all duration-500 overflow-hidden ${activeShiftStart
        ? 'bg-indigo-950/20 border-indigo-500/20 shadow-inner'
        : 'bg-slate-900 border-slate-800'
        }`}>
        {activeCategory && (
          <div className="absolute top-0 inset-x-0 bg-amber-500 text-amber-950 text-xs font-black uppercase tracking-widest py-1 text-center animate-pulse z-20">
            Current Status: {activeCategory.name}
          </div>
        )}
        <div className="flex flex-col items-center relative z-10 w-full">
          <div className="mb-8 text-center">
            <div className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Current Time</div>
            <div className="text-3xl font-mono text-slate-400 font-bold tabular-nums">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
          </div>
          <div className="text-center mb-10 w-full">
            <div className={`text-xs font-bold uppercase tracking-widest mb-2 flex items-center justify-center gap-2 ${activeShiftStart ? 'text-indigo-400' : 'text-slate-600'}`}>
              <Clock className={`w-3 h-3 ${activeShiftStart ? 'animate-pulse' : ''}`} />
              {activeShiftStart ? "Shift Duration" : "Ready to Start"}
            </div>
            <div className={`text-7xl md:text-8xl font-mono font-black tracking-tighter tabular-nums ${activeShiftStart ? 'text-white' : 'text-slate-700'}`}>
              {formatTime(elapsedShift)}
            </div>
            {activeBreak && (
              <div className="mt-4 inline-flex items-center gap-2 text-amber-400 font-mono text-sm bg-amber-950/40 px-4 py-2 rounded-full border border-amber-500/10">
                <Utensils className="w-3 h-3" />
                <span>Break Duration: {formatTime(elapsedBreak)}</span>
              </div>
            )}
          </div>
          {!activeShiftStart ? (
            <button
              onClick={handleStartShift}
              className="w-full max-w-sm group relative flex items-center justify-center gap-3 px-8 py-4 bg-indigo-600 text-white font-bold text-lg rounded-2xl hover:bg-indigo-500 hover:shadow-xl hover:shadow-indigo-500/20 hover:-translate-y-0.5 transition-all"
            >
              <Play className="w-6 h-6 fill-current" /> Start Work Shift
            </button>
          ) : (
            <button
              onClick={handleEndShiftClick}
              className="w-full max-w-sm flex items-center justify-center gap-3 px-8 py-4 bg-slate-800 text-slate-200 border border-slate-700 font-bold text-lg rounded-2xl hover:bg-rose-950/30 hover:border-rose-500/50 hover:text-rose-400 transition-all"
            >
              <Square className="w-5 h-5 fill-current" /> End Shift
            </button>
          )}
        </div>
      </div>
      {activeShiftStart && (
        <div className="grid grid-cols-3 gap-4 animate-in slide-in-from-bottom-2 duration-500">
          {activeBreak ? (
            <button
              onClick={handleResumeShift}
              className="col-span-3 bg-amber-600 hover:bg-amber-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg shadow-amber-900/20 transition-all text-lg"
            >
              <RotateCcw className="w-6 h-6" /> Resume Work
            </button>
          ) : (
            <>
              {shiftCategories.filter(s => s.type !== 'Work').map((cat) => {
                const Icon = ICON_MAP[cat.icon] || Coffee;
                return (
                  <button
                    key={cat.id}
                    onClick={() => handleStartBreak(cat.id)}
                    className="bg-slate-900 border border-slate-800 hover:border-indigo-500/30 hover:bg-slate-800/80 text-slate-400 hover:text-indigo-300 py-4 rounded-2xl flex flex-col items-center gap-2 transition-all group"
                  >
                    <Icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
};