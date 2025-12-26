import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface TaskTypeConfig {
    id: string;
    name: string;
    targetSeconds: number;
    icon: string;
    colorTheme: string;
}

export interface ShiftCategoryConfig {
    id: string;
    name: string;
    type: 'Work' | 'Lunch' | 'Break';
    icon: string;
}

interface ConfigState {
    taskTypes: TaskTypeConfig[];
    shiftCategories: ShiftCategoryConfig[];
    addTaskType: (config: Omit<TaskTypeConfig, 'id'>) => void;
    updateTaskType: (id: string, config: Partial<TaskTypeConfig>) => void;
    deleteTaskType: (id: string) => void;
    addShiftCategory: (config: Omit<ShiftCategoryConfig, 'id'>) => void;
    updateShiftCategory: (id: string, config: Partial<ShiftCategoryConfig>) => void;
    deleteShiftCategory: (id: string) => void;
    resetToDefaults: () => void;
}

const DEFAULT_TASK_TYPES: TaskTypeConfig[] = [
    { id: '1', name: "Add Perception Label", targetSeconds: 8 * 60, icon: 'Tag', colorTheme: "indigo" },
    { id: '2', name: "Create Task", targetSeconds: 30 * 60, icon: 'CheckSquare', colorTheme: "emerald" },
    { id: '3', name: "image-color-picker", targetSeconds: 25 * 60, icon: 'Pipette', colorTheme: "pink" },
    { id: '4', name: "Person Isolation Box", targetSeconds: 12 * 60, icon: 'Box', colorTheme: "amber" },
    { id: '5', name: "Group Person Removal", targetSeconds: 15 * 60, icon: 'UserMinus', colorTheme: "rose" },
    { id: '6', name: "Video Scene Expansion", targetSeconds: 5 * 60, icon: 'Expand', colorTheme: "sky" },
    { id: '7', name: "Pattern Extraction", targetSeconds: 15 * 60, icon: 'Shapes', colorTheme: "teal" }
];

const DEFAULT_SHIFT_CATEGORIES: ShiftCategoryConfig[] = [
    { id: 's1', name: "Work Shift", type: 'Work', icon: 'Briefcase' },
    { id: 's2', name: "Lunch Break", type: 'Lunch', icon: 'Utensils' },
    { id: 's3', name: "Morning Break", type: 'Break', icon: 'Coffee' },
    { id: 's4', name: "Afternoon Break", type: 'Break', icon: 'Coffee' }
];

export const useConfigStore = create<ConfigState>()(
    persist(
        (set) => ({
            taskTypes: DEFAULT_TASK_TYPES,
            shiftCategories: DEFAULT_SHIFT_CATEGORIES,
            addTaskType: (config) => set((state) => ({
                taskTypes: [...state.taskTypes, { ...config, id: crypto.randomUUID() }]
            })),
            updateTaskType: (id, config) => set((state) => ({
                taskTypes: state.taskTypes.map(t => t.id === id ? { ...t, ...config } : t)
            })),
            deleteTaskType: (id) => set((state) => ({
                taskTypes: state.taskTypes.filter(t => t.id !== id)
            })),
            addShiftCategory: (config) => set((state) => ({
                shiftCategories: [...state.shiftCategories, { ...config, id: crypto.randomUUID() }]
            })),
            updateShiftCategory: (id, config) => set((state) => ({
                shiftCategories: state.shiftCategories.map(s => s.id === id ? { ...s, ...config } : s)
            })),
            deleteShiftCategory: (id) => set((state) => ({
                shiftCategories: state.shiftCategories.filter(s => s.id !== id)
            })),
            resetToDefaults: () => set({ taskTypes: DEFAULT_TASK_TYPES, shiftCategories: DEFAULT_SHIFT_CATEGORIES })
        }),
        {
            name: 'joblogger_config_store_v2', // Versioning for schema change
        }
    )
);
