import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { Trash2, History, CheckCircle, Download, Upload, Clock, Tag, CheckSquare, Coffee, Briefcase, LayoutDashboard, Table, FileSpreadsheet, FileText, Pipette, Box, UserMinus, Expand, Edit2, Save, X, Shapes, Settings, PartyPopper, Plus, Search, Timer, Utensils, RotateCcw } from 'lucide-react';
import { Task } from './types';
import { TaskInput } from './components/TaskInput';
import { Card } from './components/Card';
import { StatsChart } from './components/StatsChart';
import { AiInsight } from './components/AiInsight';
import { ShiftManager } from './components/ShiftManager';
import { ShiftAnalytics } from './components/ShiftAnalytics';
import { SettingsModal } from './components/SettingsModal';
import { GitHubHeatmap } from './components/GitHubHeatmap';
import { useTaskStore } from './store/useTaskStore';
import { useShiftStore } from './store/useShiftStore';
import { useConfigStore } from './store/useConfigStore';
import { useProductivityAlerts } from './hooks/useProductivityAlerts';
import { useAuthStore } from './store/useAuthStore';
import { AuthModal } from './components/AuthModal';
import { supabase } from './services/supabaseClient';
import { APP_METADATA } from './constants';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Bell, BellOff, User } from 'lucide-react';

export const App: React.FC = () => {
  const { tasks, deleteTask, updateTask, setTasks } = useTaskStore();
  const { shiftLogs, deleteShiftLog, setShiftLogs, activeShiftStart, activeBreak } = useShiftStore();
  const { user, session, setSession, signOut } = useAuthStore();

  const { requestPermission } = useProductivityAlerts(!!activeShiftStart, !!activeBreak);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'timesheet'>('dashboard');
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission>(
    typeof window !== 'undefined' ? Notification.permission : 'default'
  );

  // --- CLOUD SYNC LOGIC ---
  const handleSync = async () => {
    if (!user) return;
    setIsSyncing(true);
    try {
      // Basic merge helper
      const merge = (local: any[], remote: any[]) => {
        const ids = new Set(local.map(i => i.id));
        const uniqueRemote = remote.filter(i => !ids.has(i.id));
        return [...local, ...uniqueRemote];
      };

      // 1. Sync Tasks
      const { data: rTasks, error: tError } = await supabase.from('tasks').select('*');
      if (!tError && rTasks) setTasks(merge(tasks, rTasks));
      await supabase.from('tasks').upsert(tasks);

      // 2. Sync Shifts
      const { data: rShifts, error: sError } = await supabase.from('shift_logs').select('*');
      if (!sError && rShifts) setShiftLogs(merge(shiftLogs, rShifts));
      await supabase.from('shift_logs').upsert(shiftLogs);

      alert("Sync Complete! Your data is safe in the cloud.");
    } catch (err: any) {
      console.error("Sync Error:", err);
      alert("Sync Failed. Please check your Supabase configuration.");
    } finally {
      setIsSyncing(false);
    }
  };

  // --- AUTH LISTENER ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, [setSession]);

  const handleEnableNotifications = async () => {
    await requestPermission();
    setNotificationStatus(Notification.permission);
  };

  // --- VERSION CHECKER ---
  useEffect(() => {
    const storedVersion = localStorage.getItem('joblogger_version');
    const currentVersion = APP_METADATA.version;

    if (storedVersion !== currentVersion) {
      setShowUpdateModal(true);
      localStorage.setItem('joblogger_version', currentVersion);
    }
  }, []);

  // --- DATA MIGRATION ---
  useEffect(() => {
    // We use a new internal flag to ensure this recovery run only happens once
    const isMigrated = localStorage.getItem('joblogger_recovery_run_v2');
    if (isMigrated) return;

    const legacyTasks = localStorage.getItem('joblogger_tasks');
    const legacyShifts = localStorage.getItem('joblogger_shifts');

    if (legacyTasks) {
      try {
        let parsedTasks = JSON.parse(legacyTasks);
        // Handle both raw array (Legacy) and old Zustand format if it exists
        if (parsedTasks && parsedTasks.state) parsedTasks = parsedTasks.state.tasks;

        if (Array.isArray(parsedTasks) && parsedTasks.length > 0) {
          const existingIds = new Set(tasks.map(t => t.id));
          const uniqueLegacy = parsedTasks.filter(t => !existingIds.has(t.id));
          if (uniqueLegacy.length > 0) {
            setTasks([...tasks, ...uniqueLegacy]);
            console.log(`Migrated ${uniqueLegacy.length} tasks.`);
          }
        }
      } catch (e) { console.error("Task migration error:", e); }
    }

    if (legacyShifts) {
      try {
        let parsedShifts = JSON.parse(legacyShifts);
        // Handle both raw array (Legacy) and old Zustand format if it exists
        if (parsedShifts && parsedShifts.state) parsedShifts = parsedShifts.state.shiftLogs;

        if (Array.isArray(parsedShifts) && parsedShifts.length > 0) {
          const existingIds = new Set(shiftLogs.map(s => s.id));
          const uniqueLegacy = parsedShifts.filter(s => !existingIds.has(s.id));
          if (uniqueLegacy.length > 0) {
            setShiftLogs([...shiftLogs, ...uniqueLegacy]);
            console.log(`Migrated ${uniqueLegacy.length} shifts.`);
          }
        }
      } catch (e) { console.error("Shift migration error:", e); }
    }

    localStorage.setItem('joblogger_recovery_run_v2', 'true');
  }, [tasks, shiftLogs, setTasks, setShiftLogs]);

  // --- TASK EDITING STATE ---
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState<string>('');
  const [editTaskHours, setEditTaskHours] = useState(0);
  const [editTaskMinutes, setEditTaskMinutes] = useState(0);
  const [editTaskSeconds, setEditTaskSeconds] = useState(0);

  const todayTasks = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return tasks.filter(task => {
      const taskDate = new Date(task.timestamp).toISOString().split('T')[0];
      return taskDate === today;
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [tasks]);

  const todayShiftLogs = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return shiftLogs.filter(log => {
      const logDate = new Date(log.startTime).toISOString().split('T')[0];
      return logDate === today;
    }).sort((a, b) => b.startTime - a.startTime);
  }, [shiftLogs]);

  // Stats Calculations
  const taskTypes = useConfigStore(state => state.taskTypes);
  const calcStats = useCallback((title: string) => {
    const filtered = todayTasks.filter(t => t.title === title);
    const totalSecs = filtered.reduce((acc, t) => acc + (t.duration || 0), 0);
    return { count: filtered.length, duration: totalSecs };
  }, [todayTasks]);

  const totalWorkSeconds = useMemo(() => {
    return todayShiftLogs
      .filter(log => log.category === 'Work')
      .reduce((acc, log) => acc + log.duration, 0);
  }, [todayShiftLogs]);

  const formatDurationPrecise = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  const handleDeleteTask = (id: string) => {
    if (window.confirm('Remove this task?')) {
      deleteTask(id);
    }
  };

  // --- TASK EDITING LOGIC ---
  const handleEditTaskClick = (task: Task) => {
    setEditingTask(task);
    setEditTaskTitle(task.title);
    const h = Math.floor(task.duration / 3600);
    const m = Math.floor((task.duration % 3600) / 60);
    const s = task.duration % 60;
    setEditTaskHours(h);
    setEditTaskMinutes(m);
    setEditTaskSeconds(s);
  };

  const handleSaveTaskEdit = () => {
    if (editingTask) {
      const newDuration = (editTaskHours * 3600) + (editTaskMinutes * 60) + editTaskSeconds;
      updateTask(editingTask.id, { title: editTaskTitle, duration: newDuration });
      setEditingTask(null);
    }
  };

  // Icon mapping for dynamic rendering
  const ICON_MAP: Record<string, React.ElementType> = {
    Tag, CheckSquare, Pipette, Box, UserMinus, Expand, Shapes, Clock, Plus, Search, Timer, CheckCircle, Briefcase, Coffee, Utensils
  };

  const getTaskIcon = useCallback((title: string) => {
    const config = taskTypes.find(t => t.name === title);
    if (config) {
      const IconComp = ICON_MAP[config.icon];
      if (IconComp) return <IconComp className="w-4 h-4" />;
    }
    return <CheckCircle className="w-4 h-4" />;
  }, [taskTypes]);

  const getTaskColorClass = useCallback((title: string) => {
    const config = taskTypes.find(t => t.name === title);
    const theme = config ? config.colorTheme : 'slate';

    const colorMap: Record<string, string> = {
      indigo: 'bg-indigo-500/10 text-indigo-400',
      emerald: 'bg-emerald-500/10 text-emerald-400',
      pink: 'bg-pink-500/10 text-pink-400',
      amber: 'bg-amber-500/10 text-amber-400',
      rose: 'bg-rose-500/10 text-rose-400',
      sky: 'bg-sky-500/10 text-sky-400',
      teal: 'bg-teal-500/10 text-teal-400',
      slate: 'bg-slate-500/10 text-slate-400',
    };

    return colorMap[theme] || colorMap['slate'];
  }, [taskTypes]);

  // --- EXPORT FUNCTIONS ---
  const prepareExportData = useCallback(() => {
    const summaryData: Record<string, any> = {};

    shiftLogs.forEach(log => {
      const date = new Date(log.startTime).toLocaleDateString('en-US');
      if (!summaryData[date]) summaryData[date] = { date, workSeconds: 0, breakSeconds: 0, taskCount: 0 };
      if (log.category === 'Work') summaryData[date].workSeconds += log.duration;
      else summaryData[date].breakSeconds += log.duration;
    });

    tasks.forEach(task => {
      const date = new Date(task.timestamp).toLocaleDateString('en-US');
      if (!summaryData[date]) summaryData[date] = { date, workSeconds: 0, breakSeconds: 0, taskCount: 0 };
      summaryData[date].taskCount += 1;
    });

    return {
      summary: Object.values(summaryData).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()),
      shifts: shiftLogs.map(l => ({
        date: new Date(l.startTime).toLocaleDateString('en-US'),
        start: new Date(l.startTime).toLocaleTimeString(),
        end: new Date(l.endTime).toLocaleTimeString(),
        category: l.category,
        label: l.label,
        duration: formatDurationPrecise(l.duration)
      })),
      tasks: tasks.map(t => ({
        date: new Date(t.timestamp).toLocaleDateString('en-US'),
        time: new Date(t.timestamp).toLocaleTimeString(),
        title: t.title,
        duration: formatDurationPrecise(t.duration)
      }))
    };
  }, [shiftLogs, tasks]);

  const handleExportExcel = useCallback(() => {
    const data = prepareExportData();
    const workbook = XLSX.utils.book_new();

    const summaryWs = XLSX.utils.json_to_sheet(data.summary.map((d: any) => ({
      Date: d.date,
      "Total Work Time": formatDurationPrecise(d.workSeconds),
      "Total Break Time": formatDurationPrecise(d.breakSeconds),
      "Tasks Completed": d.taskCount
    })));
    XLSX.utils.book_append_sheet(workbook, summaryWs, "Daily Analytics");

    const shiftsWs = XLSX.utils.json_to_sheet(data.shifts);
    XLSX.utils.book_append_sheet(workbook, shiftsWs, "Shift Logs");

    const tasksWs = XLSX.utils.json_to_sheet(data.tasks);
    XLSX.utils.book_append_sheet(workbook, tasksWs, "Task Logs");

    XLSX.writeFile(workbook, `JobLogger_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  }, [prepareExportData]);

  const handleExportPDF = useCallback(() => {
    const data = prepareExportData();
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.setTextColor(79, 70, 229);
    doc.text("JobLogger Report", 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("Daily Analytics Summary", 14, 40);

    autoTable(doc, {
      startY: 45,
      head: [['Date', 'Total Work Time', 'Total Break Time', 'Tasks Completed']],
      body: data.summary.map((d: any) => [d.date, formatDurationPrecise(d.workSeconds), formatDurationPrecise(d.breakSeconds), d.taskCount]),
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
    });

    let finalY = (doc as any).lastAutoTable.finalY || 50;
    doc.setFontSize(14);
    doc.text("Detailed Shift Logs", 14, finalY + 15);
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Date', 'Start', 'End', 'Category', 'Label', 'Duration']],
      body: data.shifts.map((s: any) => [s.date, s.start, s.end, s.category, s.label, s.duration]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42] },
    });

    finalY = (doc as any).lastAutoTable.finalY || 50;
    if (finalY > 250) { doc.addPage(); finalY = 20; } else { finalY += 15; }
    doc.setFontSize(14);
    doc.text("Detailed Task Logs", 14, finalY);
    autoTable(doc, {
      startY: finalY + 5,
      head: [['Date', 'Time', 'Title', 'Duration']],
      body: data.tasks.map((t: any) => [t.date, t.time, t.title, t.duration]),
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] },
    });
    doc.save(`JobLogger_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  }, [prepareExportData]);

  const handleExportJSON = useCallback(() => {
    const exportData = { tasks, shiftLogs };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "joblogger_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }, [tasks, shiftLogs]);

  const handleImport = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string);
        const mergeData = (current: any[], incoming: any[]) => {
          const existingIds = new Set(current.map((item: any) => item.id));
          const uniqueIncoming = incoming.filter((item: any) => !existingIds.has(item.id));
          return [...uniqueIncoming, ...current];
        };
        const choice = window.prompt("Import Options:\n\nType 'merge' to combine with existing data.\nType 'replace' to overwrite existing data.\nType 'cancel' to stop.", "merge");
        if (!choice || choice.toLowerCase() === 'cancel') return;
        if (choice.toLowerCase() === 'merge') {
          if (Array.isArray(importedData)) setTasks(mergeData(tasks, importedData));
          else {
            if (importedData.tasks) setTasks(mergeData(tasks, importedData.tasks));
            if (importedData.shiftLogs) setShiftLogs(mergeData(shiftLogs, importedData.shiftLogs));
          }
          alert("Data merged successfully.");
        }
        else if (choice.toLowerCase() === 'replace') {
          if (window.confirm("This will delete all current data and replace it with the backup. Are you sure?")) {
            if (Array.isArray(importedData)) setTasks(importedData);
            else {
              if (importedData.tasks) setTasks(importedData.tasks);
              if (importedData.shiftLogs) setShiftLogs(importedData.shiftLogs);
            }
            alert("Data replaced successfully.");
          }
        }
      } catch (err) { alert('Invalid JSON file'); }
    };
    reader.readAsText(file);
    event.target.value = '';
  }, [tasks, shiftLogs, setTasks, setShiftLogs]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30 flex flex-col">
      <div className="max-w-7xl mx-auto px-4 py-8 md:px-8 space-y-8 w-full flex-1 flex flex-col">

        {/* Header Section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight">
              Job<span className="text-indigo-500">Logger</span>
            </h1>
            <p className="text-slate-400 font-medium text-sm mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-900/80 p-1.5 rounded-xl border border-slate-800/50 backdrop-blur-sm self-start md:self-auto">
            {/* Navigation Tabs */}
            <div className="flex gap-1 w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => setActiveTab('timesheet')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'timesheet' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
              >
                <Table className="w-4 h-4" />
                <span>Time Sheet</span>
              </button>
            </div>

            <div className="h-6 w-px bg-slate-800 mx-1 hidden sm:block"></div>

            <div className="flex items-center gap-1 w-full sm:w-auto">
              <button
                onClick={handleExportExcel}
                className="p-2.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-lg transition-colors"
                title="Export Excel"
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>
              <button
                onClick={handleExportPDF}
                className="p-2.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                title="Export PDF"
              >
                <FileText className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block"></div>

              <label className="p-2.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors" title="Import Backup">
                <Upload className="w-4 h-4" />
                <input type="file" accept=".json" onChange={handleImport} className="hidden" />
              </label>
              <button onClick={handleExportJSON} className="p-2.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors" title="Backup JSON">
                <Download className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block"></div>

              <button
                onClick={handleEnableNotifications}
                className={`p-2.5 rounded-lg transition-all ${notificationStatus === 'granted' ? 'text-indigo-400 hover:bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                title={notificationStatus === 'granted' ? "Break Alerts: Enabled" : "Enable Break Alerts"}
              >
                {notificationStatus === 'granted' ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </button>

              <button
                onClick={handleSync}
                disabled={isSyncing || !user}
                className={`p-2.5 rounded-lg transition-all ${user ? 'text-emerald-400 hover:bg-slate-800' : 'text-slate-400 opacity-20'}`}
                title={user ? "Sync with Cloud" : "Sign In to Sync"}
              >
                <div className={isSyncing ? 'animate-spin' : ''}>
                  <RotateCcw className="w-4 h-4" />
                </div>
              </button>

              <button
                onClick={() => user ? signOut() : setShowAuthModal(true)}
                className={`p-2.5 rounded-lg transition-all ${user ? 'text-indigo-400 hover:bg-slate-800' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
                title={user ? `Signed in as ${user.email} (Click to Sign Out)` : "Sign In to Sync"}
              >
                <User className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block"></div>

              <button
                onClick={() => setShowSettings(true)}
                className="p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
        {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}

        {/* Global Shift Manager - Full Width */}
        <div className="w-full">
          <ShiftManager />
        </div>

        {/* --- VIEW: TASK DASHBOARD --- */}
        <div className={activeTab === 'dashboard' ? 'grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch animate-in fade-in slide-in-from-bottom-4 duration-500' : 'hidden'}>

          {/* Left Column: Input and Unified Logs */}
          <div className="lg:col-span-2 flex flex-col gap-8 h-full">

            <Card title="Task Control" className="bg-slate-900/50">
              <TaskInput />
            </Card>

            {/* Combined Log Card */}
            <Card title="Daily Activity Log" className="bg-slate-900/50 flex-1 flex flex-col">
              <div className="space-y-8 flex-1">

                {/* Section 1: Shift Timeline */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Shift Timeline
                    </h4>
                    {todayShiftLogs.length > 0 && <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded-full">{todayShiftLogs.length} entries</span>}
                  </div>

                  {todayShiftLogs.length === 0 ? (
                    <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl bg-slate-900/30">
                      <p className="text-slate-500 text-sm">No shift activity recorded yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {todayShiftLogs.map(log => (
                        <div key={log.id} className="flex items-center justify-between p-4 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl transition-colors group">
                          <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${log.category === 'Work' ? 'bg-indigo-500/10 text-indigo-400' :
                              log.category === 'Lunch' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                              }`}>
                              {log.category === 'Work' ? <Briefcase className="w-5 h-5" /> : <Coffee className="w-5 h-5" />}
                            </div>
                            <div>
                              <p className="font-bold text-slate-200">{log.label}</p>
                              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                                <span>{new Date(log.endTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                <span>•</span>
                                <span>{new Date(log.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </div>
                          </div>
                          <div className="font-mono text-slate-300 font-bold bg-slate-800/50 px-3 py-1 rounded-lg">
                            {formatDurationPrecise(log.duration)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-px bg-slate-800/50 w-full" />

                {/* Section 2: Task History */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <CheckSquare className="w-3 h-3" /> Completed Tasks
                    </h4>
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded-full">{todayTasks.length} items</span>
                  </div>

                  {todayTasks.length === 0 ? (
                    <div className="text-center py-12 bg-slate-900/30 rounded-xl border border-dashed border-slate-800">
                      <History className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                      <p className="text-slate-500 text-sm font-medium">No tasks logged yet today.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {todayTasks.map((task) => (
                        <div key={task.id} className="group flex items-center justify-between p-4 bg-slate-900 border border-slate-800 hover:border-indigo-500/30 rounded-xl transition-all">
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${getTaskColorClass(task.title)}`}>
                              {getTaskIcon(task.title)}
                            </div>
                            <div>
                              <p className="font-bold text-slate-300 text-sm">{task.title}</p>
                              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                                <span>{new Date(task.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                <span>•</span>
                                <span>{new Date(task.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {task.duration > 0 && (
                              <span className={`px-2 py-1 rounded text-xs font-mono font-bold bg-slate-800 text-slate-400 mr-2`}>
                                {formatDurationPrecise(task.duration)}
                              </span>
                            )}
                            {/* EDIT BUTTON */}
                            <button
                              onClick={() => handleEditTaskClick(task)}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-slate-800 hover:bg-indigo-600 text-slate-400 hover:text-white rounded-lg transition-all"
                              title="Edit Task"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white rounded-lg transition-all"
                              title="Delete Task"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Right Column: Analytics & Stats */}
          <div className="flex flex-col gap-6 h-full">

            <AiInsight />

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
              {/* Total Work Hours Counter */}
              <Card className="relative overflow-hidden bg-gradient-to-br from-slate-900 to-indigo-950/20 border-indigo-500/20">
                <div className="relative z-10 text-center py-2">
                  <h2 className="text-indigo-400 uppercase tracking-widest text-[10px] font-bold mb-3 flex items-center justify-center gap-2">
                    <Clock className="w-3 h-3" />
                    Total Work Today
                  </h2>
                  <div className="text-3xl lg:text-4xl font-mono font-black text-white tracking-tighter tabular-nums">
                    {formatDurationPrecise(totalWorkSeconds)}
                  </div>
                </div>
              </Card>

              {/* Task Counter */}
              <Card className="text-center py-2 bg-slate-900">
                <h2 className="text-slate-500 uppercase tracking-widest text-[10px] font-bold mb-3">Tasks Completed</h2>
                <div className="text-5xl lg:text-6xl font-black text-white tracking-tighter tabular-nums">
                  {todayTasks.length}
                </div>
              </Card>
            </div>

            {/* Breakdown Stats - Dynamically rendered */}
            <div className="grid grid-cols-2 gap-3">
              {taskTypes.map(type => {
                const stats = calcStats(type.name);
                if (stats.count === 0) return null;
                return (
                  <div key={type.id} className={`${getTaskColorClass(type.name)} bg-opacity-5 border border-current rounded-xl p-3 flex flex-col justify-between`}>
                    <div className="flex items-center gap-2 font-bold text-xs mb-1">
                      {getTaskIcon(type.name)} {type.name.split(' ')[0]}
                    </div>
                    <div className="flex items-end justify-between">
                      <div className="text-xs text-slate-500 font-mono">{formatDurationPrecise(stats.duration)}</div>
                      <div className="text-2xl font-black text-white leading-none">{stats.count}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Weekly Chart */}
            <Card title="" className="flex-1 flex flex-col min-h-[400px] p-0 overflow-hidden bg-slate-900 border border-slate-800">
              <StatsChart />
            </Card>

            {/* Activity Heatmap */}
            <GitHubHeatmap />

          </div>
        </div>

        {/* --- VIEW: TIME SHEET ANALYTICS --- */}
        <div className={activeTab === 'timesheet' ? 'animate-in fade-in slide-in-from-bottom-4 duration-500' : 'hidden'}>
          <ShiftAnalytics />
        </div>

        {/* Update Notification Modal */}
        {showUpdateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
            <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl shadow-2xl max-w-lg w-full p-8 text-center animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 bg-indigo-600/20 text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-6">
                <PartyPopper className="w-10 h-10" />
              </div>
              <h3 className="text-3xl font-black text-white mb-2">New Version Available!</h3>
              <p className="text-indigo-400 font-bold mb-4">Welcome to v{APP_METADATA.version}</p>

              <div className="text-left bg-slate-950/50 rounded-2xl p-6 border border-slate-800 mb-8">
                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">What's New:</h4>
                <ul className="space-y-3 text-slate-300">
                  <li className="flex gap-3 text-sm">
                    <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                    <span><b>Major Performance Upgrade:</b> Powered by Zustand state management.</span>
                  </li>
                  <li className="flex gap-3 text-sm">
                    <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                    <span><b>New Analytics Views:</b> Daily, Weekly, and Monthly performance tracking.</span>
                  </li>
                  <li className="flex gap-3 text-sm">
                    <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                    <span><b>More Tasks:</b> Added Video Scene Expansion and Pattern Extraction labels.</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={() => setShowUpdateModal(false)}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-600/20 transition-all text-lg"
              >
                Let's Go!
              </button>
            </div>
          </div>
        )}

        {/* --- EDIT TASK MODAL --- */}
        {editingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200">

              <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-indigo-500" /> Edit Task Entry
                </h3>
                <button onClick={() => setEditingTask(null)} className="text-slate-500 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4 mb-8">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Task Title</label>
                  <input
                    type="text"
                    value={editTaskTitle}
                    onChange={(e) => setEditTaskTitle(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Hours</label>
                    <input
                      type="number"
                      min="0"
                      value={editTaskHours}
                      onChange={(e) => setEditTaskHours(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Minutes</label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={editTaskMinutes}
                      onChange={(e) => setEditTaskMinutes(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Seconds</label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={editTaskSeconds}
                      onChange={(e) => setEditTaskSeconds(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-center text-white font-mono font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleSaveTaskEdit}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2"
              >
                <Save className="w-5 h-5" /> Save Changes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
