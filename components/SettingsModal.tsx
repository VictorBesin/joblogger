import React, { useState } from 'react';
import { X, Plus, Save, Trash2, Tag, CheckSquare, Pipette, Box, UserMinus, Expand, Shapes, Clock, Palette, Type, Search, Edit2, Briefcase, Utensils, Coffee } from 'lucide-react';
import { useConfigStore, TaskTypeConfig } from '../store/useConfigStore';

const ICON_MAP: Record<string, React.ElementType> = {
    Tag, CheckSquare, Pipette, Box, UserMinus, Expand, Shapes, Clock, Plus, Search, Briefcase, Utensils, Coffee
};

const COLOR_THEMES = ["indigo", "emerald", "pink", "amber", "rose", "sky", "teal", "slate"];
const SHIFT_TYPES: ('Work' | 'Lunch' | 'Break')[] = ['Work', 'Lunch', 'Break'];

interface SettingsModalProps {
    onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
    const {
        taskTypes, addTaskType, updateTaskType, deleteTaskType,
        shiftCategories, addShiftCategory, updateShiftCategory, deleteShiftCategory,
        resetToDefaults
    } = useConfigStore();

    const [activeTab, setActiveTab] = useState<'tasks' | 'shifts'>('tasks');
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [targetMins, setTargetMins] = useState(0);
    const [icon, setIcon] = useState('Tag');
    const [colorTheme, setColorTheme] = useState('indigo');
    const [shiftType, setShiftType] = useState<'Work' | 'Lunch' | 'Break'>('Break');

    const handleStartEditTask = (task: TaskTypeConfig) => {
        setEditingId(task.id);
        setName(task.name);
        setTargetMins(Math.floor(task.targetSeconds / 60));
        setIcon(task.icon);
        setColorTheme(task.colorTheme);
    };

    const handleStartEditShift = (cat: any) => {
        setEditingId(cat.id);
        setName(cat.name);
        setShiftType(cat.type);
        setIcon(cat.icon);
    };

    const handleSave = () => {
        if (activeTab === 'tasks') {
            const config = { name, targetSeconds: targetMins * 60, icon, colorTheme };
            if (editingId) updateTaskType(editingId, config);
            else addTaskType(config);
        } else {
            const config = { name, type: shiftType, icon };
            if (editingId) updateShiftCategory(editingId, config);
            else addShiftCategory(config);
        }
        resetForm();
    };

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setTargetMins(0);
        setIcon('Tag');
        setColorTheme('indigo');
        setShiftType('Break');
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">

                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-600/20 text-indigo-400 rounded-xl">
                            <Palette className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Application Configuration</h2>
                            <p className="text-xs text-slate-500 font-medium">Customize your workflow and performance targets</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex bg-slate-950 p-1 m-6 mb-0 rounded-2xl border border-slate-800">
                    <button
                        onClick={() => { setActiveTab('tasks'); resetForm(); }}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'tasks' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Task Types
                    </button>
                    <button
                        onClick={() => { setActiveTab('shifts'); resetForm(); }}
                        className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'shifts' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                        Shift Categories
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8">

                    {/* Form Section */}
                    <div className="bg-slate-950/50 rounded-2xl border border-slate-800 p-6 space-y-6">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                            {editingId ? `Edit ${activeTab === 'tasks' ? 'Task' : 'Category'}` : `Create New ${activeTab === 'tasks' ? 'Task Type' : 'Shift Category'}`}
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="space-y-2 lg:col-span-2">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Display Name</label>
                                <div className="relative">
                                    <Type className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                    <input
                                        type="text" value={name} onChange={(e) => setName(e.target.value)}
                                        placeholder={activeTab === 'tasks' ? "e.g. Video Review" : "e.g. Coffee Break"}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                                    />
                                </div>
                            </div>

                            {activeTab === 'tasks' ? (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target AHT (Minutes)</label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                        <input
                                            type="number" value={targetMins} onChange={(e) => setTargetMins(parseInt(e.target.value) || 0)}
                                            className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Logic Type</label>
                                    <select
                                        value={shiftType} onChange={(e) => setShiftType(e.target.value as any)}
                                        className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all appearance-none"
                                    >
                                        {SHIFT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Icon</label>
                                <select
                                    value={icon} onChange={(e) => setIcon(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all appearance-none"
                                >
                                    {Object.keys(ICON_MAP).map(k => <option key={k} value={k}>{k}</option>)}
                                </select>
                            </div>

                            {activeTab === 'tasks' && (
                                <div className="space-y-2 lg:col-span-4">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Color Theme</label>
                                    <div className="flex flex-wrap gap-2">
                                        {COLOR_THEMES.map(t => (
                                            <button
                                                key={t} onClick={() => setColorTheme(t)}
                                                className={`w-10 h-10 rounded-full border-2 transition-all ${colorTheme === t ? 'scale-110 border-white ring-2 ring-indigo-500/20' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                                style={{ backgroundColor: `var(--${t}-500, ${t})` }}
                                                title={t}
                                            />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            {editingId && (
                                <button onClick={resetForm} className="px-6 py-2.5 text-sm font-bold text-slate-400 hover:text-white transition-colors">Cancel</button>
                            )}
                            <button
                                onClick={handleSave} disabled={!name}
                                className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2"
                            >
                                <Save className="w-4 h-4" /> {editingId ? "Update Item" : "Add to Config"}
                            </button>
                        </div>
                    </div>

                    {/* List Section */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Active {activeTab === 'tasks' ? 'Task Types' : 'Shift Categories'}</h3>
                            <button onClick={() => { if (window.confirm('Reset everything to default?')) resetToDefaults() }} className="text-[10px] font-bold text-rose-400 hover:text-rose-300 transition-colors uppercase tracking-widest">Reset All to Defaults</button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(activeTab === 'tasks' ? taskTypes : shiftCategories).map((item: any) => {
                                const Icon = ICON_MAP[item.icon] || Tag;
                                return (
                                    <div key={item.id} className="flex items-center justify-between p-4 bg-slate-900/50 border border-slate-800 rounded-2xl group hover:border-indigo-500/30 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-3 rounded-xl ${activeTab === 'tasks' ? `bg-${item.colorTheme}-500/10 text-${item.colorTheme}-400` : 'bg-slate-800 text-slate-400'}`}>
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-white text-sm">{item.name}</h4>
                                                <p className="text-xs text-slate-500 font-medium">
                                                    {activeTab === 'tasks' ? `${Math.floor(item.targetSeconds / 60)} min target` : `Internal: ${item.type}`}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => activeTab === 'tasks' ? handleStartEditTask(item) : handleStartEditShift(item)} className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-all" title="Edit"><Edit2 className="w-4 h-4" /></button>
                                            <button onClick={() => activeTab === 'tasks' ? deleteTaskType(item.id) : deleteShiftCategory(item.id)} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-all" title="Delete"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                </div>

                <div className="p-6 border-t border-slate-800 bg-slate-950/30 flex justify-end">
                    <button onClick={onClose} className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all">Close Settings</button>
                </div>

            </div>
        </div>
    );
};
