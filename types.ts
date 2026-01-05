
export interface DayPlan {
  text: string;
  completed: boolean;
}

export interface Period {
  id: number;
  goal: string;
  days: DayPlan[]; // Array of 10 days with text and status
  themeImage?: string; // Base64 string for the generated emoji/icon
}

export interface AppState {
  startDate: string; // ISO Date string YYYY-MM-DD
  periods: Period[];
}

export interface AIDailyPlanResponse {
  days: string[];
}

export type Language = 'en' | 'zh';
