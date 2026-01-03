export interface Period {
  id: number;
  goal: string;
  metric: string; // Specific measurable criteria
  days: string[]; // Array of 10 strings for daily logs
}

export interface AppState {
  startDate: string; // ISO Date string YYYY-MM-DD
  periods: Period[];
}

export interface AIDailyPlanResponse {
  days: string[];
}
