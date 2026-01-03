import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, Period } from './types';
import { generateDailyPlan } from './services/geminiService';
import PeriodRow from './components/PeriodRow';
import { Button } from './components/Button';
import { Calendar as CalendarIcon, Save, RotateCcw, ArrowDown } from 'lucide-react';

const TOTAL_PERIODS = 36;
const DAYS_PER_PERIOD = 10;
const STORAGE_KEY = '360_day_planner_v1';

const getInitialState = (): AppState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    
    // Migration: ensure structure is correct for existing users
    const periods = (parsed.periods || []).map((p: any) => ({
      ...p,
      metric: p.metric || ''
    }));

    return {
      startDate: parsed.startDate || new Date().toISOString().split('T')[0],
      periods: periods.length === 36 ? periods : Array.from({ length: TOTAL_PERIODS }, (_, i) => ({
        id: i + 1,
        goal: '',
        metric: '',
        days: Array(DAYS_PER_PERIOD).fill('')
      }))
    };
  }
  
  // Default to today as start
  const today = new Date().toISOString().split('T')[0];
  
  return {
    startDate: today,
    periods: Array.from({ length: TOTAL_PERIODS }, (_, i) => ({
      id: i + 1,
      goal: '',
      metric: '',
      days: Array(DAYS_PER_PERIOD).fill('')
    }))
  };
};

export default function App() {
  const [state, setState] = useState<AppState>(getInitialState);
  const [generatingPeriodId, setGeneratingPeriodId] = useState<number | null>(null);
  const [showSavedMsg, setShowSavedMsg] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Handle auto-save indicator
  useEffect(() => {
    const timer = setTimeout(() => setShowSavedMsg(false), 2000);
    return () => clearTimeout(timer);
  }, [showSavedMsg]);

  const updateState = useCallback((newState: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...newState }));
    setShowSavedMsg(true);
  }, []);

  const handleGoalChange = useCallback((id: number, newGoal: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => p.id === id ? { ...p, goal: newGoal } : p)
    }));
  }, []);

  const handleMetricChange = useCallback((id: number, newMetric: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => p.id === id ? { ...p, metric: newMetric } : p)
    }));
  }, []);

  const handleDayLogChange = useCallback((id: number, dayIndex: number, text: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => 
        p.id === id 
          ? { ...p, days: p.days.map((d, i) => i === dayIndex ? text : d) } 
          : p
      )
    }));
  }, []);

  const handleGenerateDailyPlan = async (periodId: number) => {
    const period = state.periods.find(p => p.id === periodId);
    if (!period || !period.goal.trim()) {
      alert("Please enter a goal for this period first.");
      return;
    }
    
    if(!process.env.API_KEY) {
        alert("API Key is missing in the environment. This feature is disabled.");
        return;
    }

    setGeneratingPeriodId(periodId);
    try {
      const dailyTasks = await generateDailyPlan(period.goal, period.metric);
      
      setState(prev => ({
        ...prev,
        periods: prev.periods.map(p => {
          if (p.id !== periodId) return p;
          
          // Merge logic: only fill empty days to respect user edits? 
          // Or overwrite? Given the button is explicit "Auto-fill", overwrite seems acceptable or we fill empties.
          // Let's fill all to provide a complete plan, user can edit later.
          return { ...p, days: dailyTasks };
        })
      }));
    } catch (error) {
      alert("Failed to generate plan. Please try again.");
    } finally {
      setGeneratingPeriodId(null);
    }
  };

  const handleClearData = () => {
    if (confirm("Are you sure you want to clear all data? This cannot be undone.")) {
      localStorage.removeItem(STORAGE_KEY);
      // Reset to default state
      const today = new Date().toISOString().split('T')[0];
      setState({
        startDate: today,
        periods: Array.from({ length: TOTAL_PERIODS }, (_, i) => ({
            id: i + 1,
            goal: '',
            metric: '',
            days: Array(DAYS_PER_PERIOD).fill('')
        }))
      });
    }
  };

  const scrollToCurrentPeriod = () => {
    const today = new Date();
    const start = new Date(state.startDate);
    const diffTime = Math.abs(today.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
    // If start date is in future, period is 1. If past 360 days, period is 36.
    let currentPeriodId = 1;
    if (today < start) {
        currentPeriodId = 1;
    } else {
        currentPeriodId = Math.min(Math.ceil(diffDays / 10), 36);
    }

    const element = document.getElementById(`period-${currentPeriodId}`);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Helper to calculate start date for a specific period row
  const getPeriodStartDate = useCallback((globalStart: string, periodIndex: number) => {
    const d = new Date(globalStart);
    d.setDate(d.getDate() + (periodIndex * DAYS_PER_PERIOD));
    return d;
  }, []);

  // Determine current active period for highlighting
  const currentPeriodId = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const start = new Date(state.startDate);
    start.setHours(0,0,0,0);
    
    const diffTime = today.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 0; // Not started
    if (diffDays >= 360) return 37; // Finished
    
    return Math.floor(diffDays / 10) + 1;
  }, [state.startDate]);

  return (
    <div className="min-h-screen pb-20">
      {/* Top Navigation / Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="bg-brand-600 text-white p-1.5 rounded-lg">
                    <CalendarIcon size={20} />
                </div>
                <h1 className="text-xl font-bold text-slate-900 hidden sm:block">360-Day Planner</h1>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 ml-2">Beta</span>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4">
                <div className="hidden md:flex flex-col items-end mr-4">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Plan Start Date</span>
                    <input 
                        type="date" 
                        value={state.startDate}
                        onChange={(e) => updateState({ startDate: e.target.value })}
                        className="text-sm font-semibold text-slate-700 bg-transparent border-none p-0 focus:ring-0 text-right cursor-pointer hover:text-brand-600"
                    />
                </div>
                 
                 <Button 
                    variant="ghost"
                    onClick={handleClearData} 
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    title="Reset Plan"
                 >
                    <RotateCcw size={16} />
                 </Button>

                 <Button 
                    variant="ghost" 
                    onClick={scrollToCurrentPeriod} 
                    title="Jump to Today"
                    className="md:hidden"
                 >
                    <ArrowDown size={18} />
                 </Button>

                 <Button 
                    variant="ghost" 
                    onClick={scrollToCurrentPeriod} 
                    className="hidden md:inline-flex text-xs"
                 >
                    Jump to Today
                 </Button>

                 <div className="h-6 w-px bg-slate-200 mx-1 hidden md:block"></div>

                 {showSavedMsg && (
                    <span className="text-xs text-green-600 font-medium animate-pulse flex items-center mr-2">
                        <Save size={12} className="mr-1"/> Saved
                    </span>
                 )}
            </div>
        </div>
        
        {/* Mobile Date Picker */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 bg-slate-50 flex justify-between items-center">
             <span className="text-xs font-semibold text-slate-500">Start Date:</span>
             <input 
                type="date" 
                value={state.startDate}
                onChange={(e) => updateState({ startDate: e.target.value })}
                className="text-sm bg-transparent border-none p-0 focus:ring-0 text-slate-700"
            />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* The 360 Grid */}
        <section>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800">Your 360-Day Roadmap</h2>
                <div className="text-sm text-slate-500">
                    <span className="font-bold text-brand-600">{(state.periods.filter(p => p.goal.trim()).length / 36 * 100).toFixed(0)}%</span> Planned
                </div>
            </div>

            <div className="space-y-4">
                {state.periods.map((period, index) => (
                    <div id={`period-${period.id}`} key={period.id}>
                        <PeriodRow 
                            period={period}
                            startDate={getPeriodStartDate(state.startDate, index)}
                            onGoalChange={handleGoalChange}
                            onMetricChange={handleMetricChange}
                            onDayLogChange={handleDayLogChange}
                            onAutoFill={handleGenerateDailyPlan}
                            isGenerating={generatingPeriodId === period.id}
                            isActive={currentPeriodId === period.id}
                        />
                    </div>
                ))}
            </div>
        </section>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 mt-12 text-center text-slate-500 text-sm">
        <p>360-Day Planner &bull; Focus on 10 days at a time.</p>
      </footer>
    </div>
  );
}
