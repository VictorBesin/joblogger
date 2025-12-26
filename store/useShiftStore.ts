import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ShiftLog } from '../types';

interface ShiftState {
    shiftLogs: ShiftLog[];
    activeShiftStart: number | null;
    activeBreak: { categoryId: string; startTime: number } | null;

    addShiftLog: (duration: number, category: 'Work' | 'Lunch' | 'Break', label: string) => void;
    startShift: () => void;
    endShift: (duration: number, category: 'Work' | 'Lunch' | 'Break', label: string) => void;
    startBreak: (categoryId: string) => void;
    endBreak: (duration: number, category: 'Work' | 'Lunch' | 'Break', label: string) => void;

    deleteShiftLog: (id: string) => void;
    updateShiftLog: (id: string, updates: Partial<ShiftLog>) => void;
    setShiftLogs: (logs: ShiftLog[]) => void;
}

export const useShiftStore = create<ShiftState>()(
    persist(
        (set) => ({
            shiftLogs: [],
            activeShiftStart: null,
            activeBreak: null,

            startShift: () => set({ activeShiftStart: Date.now() }),

            startBreak: (categoryId) => set({
                activeBreak: { categoryId, startTime: Date.now() }
            }),

            endBreak: (duration, category, label) => {
                const newLog: ShiftLog = {
                    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
                    startTime: Date.now() - (duration * 1000),
                    endTime: Date.now(),
                    duration,
                    category,
                    label
                };
                set((state) => ({
                    shiftLogs: [newLog, ...state.shiftLogs],
                    activeBreak: null
                }));
            },

            endShift: (duration, category, label) => {
                const newLog: ShiftLog = {
                    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
                    startTime: Date.now() - (duration * 1000),
                    endTime: Date.now(),
                    duration,
                    category,
                    label
                };
                set((state) => ({
                    shiftLogs: [newLog, ...state.shiftLogs],
                    activeShiftStart: null,
                    activeBreak: null
                }));
            },

            addShiftLog: (duration, category, label) => {
                const newLog: ShiftLog = {
                    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
                    startTime: Date.now() - (duration * 1000),
                    endTime: Date.now(),
                    duration,
                    category,
                    label
                };
                set((state) => ({ shiftLogs: [newLog, ...state.shiftLogs] }));
            },
            deleteShiftLog: (id: string) => {
                set((state) => ({ shiftLogs: state.shiftLogs.filter((l) => l.id !== id) }));
            },
            updateShiftLog: (id: string, updates: Partial<ShiftLog>) => {
                set((state) => ({
                    shiftLogs: state.shiftLogs.map((l) => (l.id === id ? { ...l, ...updates } : l))
                }));
            },
            setShiftLogs: (shiftLogs: ShiftLog[]) => set({ shiftLogs }),
        }),
        {
            name: 'joblogger_shifts_v2',
        }
    )
);
