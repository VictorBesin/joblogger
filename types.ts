export interface Task {
  id: string;
  title: string;
  timestamp: number; // Unix timestamp
  duration: number; // Duration in seconds
}

export interface DayStats {
  date: string; // YYYY-MM-DD
  count: number;
  totalDuration: number; // in minutes
}

export interface AiInsightResponse {
  summary: string;
  tip: string;
}

export interface ShiftLog {
  id: string;
  startTime: number;
  endTime: number;
  duration: number; // seconds
  category: 'Work' | 'Lunch' | 'Break';
  label: string;
}