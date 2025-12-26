import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Task } from '../types';

interface TaskState {
    tasks: Task[];
    addTask: (title: string, duration: number) => void;
    deleteTask: (id: string) => void;
    updateTask: (id: string, updates: Partial<Task>) => void;
    setTasks: (tasks: Task[]) => void;
}

export const useTaskStore = create<TaskState>()(
    persist(
        (set) => ({
            tasks: [],
            addTask: (title: string, duration: number) => {
                const newTask: Task = {
                    id: Date.now().toString(36) + Math.random().toString(36).substring(2),
                    title,
                    timestamp: Date.now(),
                    duration
                };
                set((state) => ({ tasks: [newTask, ...state.tasks] }));
            },
            deleteTask: (id: string) => {
                set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }));
            },
            updateTask: (id: string, updates: Partial<Task>) => {
                set((state) => ({
                    tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t))
                }));
            },
            setTasks: (tasks: Task[]) => set({ tasks }),
        }),
        {
            name: 'joblogger_tasks_v2',
        }
    )
);
