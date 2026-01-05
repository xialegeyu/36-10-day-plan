
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, Period, DayPlan, Language } from './types';
import { generateThemeImage } from './services/geminiService';
import PeriodRow from './components/PeriodRow';
import { CalendarView } from './components/CalendarView';
import { Button } from './components/Button';
import { Calendar as CalendarIcon, Save, RotateCcw, ArrowDown, X, LayoutGrid, List, Globe, Check } from 'lucide-react';

const TOTAL_PERIODS = 36;
const DAYS_PER_PERIOD = 10;
const STORAGE_KEY = '360_day_planner_v1';

const translations = {
  en: {
    title: "360-Day Planner",
    beta: "Beta",
    startDate: "Plan Start Date",
    reset: "Reset Plan",
    savePlan: "Save Plan",
    planSaved: "Plan Saved",
    jumpToToday: "Jump to Today",
    saved: "Saved",
    roadmapTitle: "Your 360-Day Roadmap",
    planned: "Planned",
    footer: "360-Day Planner • Focus on 10 days at a time.",
    alertGoalFirst: "Please enter a goal first.",
    alertApiKey: "API Key is missing. Feature disabled.",
    alertGenError: "Failed to generate emoji.",
    confirmClear: "Are you sure you want to clear the daily tasks for this period?",
    confirmReset: "Are you sure you want to clear all data? This cannot be undone.",
  },
  zh: {
    title: "360天计划",
    beta: "测试版",
    startDate: "计划开始日期",
    reset: "重置计划",
    savePlan: "保存计划",
    planSaved: "计划已保存",
    jumpToToday: "回到今天",
    saved: "已保存",
    roadmapTitle: "您的360天路线图",
    planned: "已规划",
    footer: "360天计划 • 专注当下的10天",
    alertGoalFirst: "请先输入目标。",
    alertApiKey: "缺少API密钥。功能已禁用。",
    alertGenError: "生成表情失败。",
    confirmClear: "您确定要清空此时段的每日任务吗？",
    confirmReset: "您确定要清空所有数据吗？此操作无法撤销。",
  }
};

const getInitialState = (): AppState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const parsed = JSON.parse(stored);
    
    // Migration: ensure structure is correct for existing users
    const periods = (parsed.periods || []).map((p: any) => {
        // Handle migration from string[] to DayPlan[]
        let migratedDays: DayPlan[] = [];
        if (Array.isArray(p.days)) {
            migratedDays = p.days.map((d: any) => {
                if (typeof d === 'string') {
                    return { text: d, completed: false };
                }
                return d;
            });
        } else {
            migratedDays = Array(DAYS_PER_PERIOD).fill({ text: '', completed: false });
        }

        // Ensure exactly 10 days
        if (migratedDays.length < DAYS_PER_PERIOD) {
             const fillCount = DAYS_PER_PERIOD - migratedDays.length;
             migratedDays = [...migratedDays, ...Array(fillCount).fill({ text: '', completed: false })];
        }

        return {
            ...p,
            themeImage: p.themeImage || undefined,
            days: migratedDays
        };
    });

    return {
      startDate: parsed.startDate || new Date().toISOString().split('T')[0],
      periods: periods.length === 36 ? periods : Array.from({ length: TOTAL_PERIODS }, (_, i) => ({
        id: i + 1,
        goal: '',
        days: Array(DAYS_PER_PERIOD).fill({ text: '', completed: false })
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
      days: Array(DAYS_PER_PERIOD).fill({ text: '', completed: false })
    }))
  };
};

export default function App() {
  const [state, setState] = useState<AppState>(getInitialState);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [language, setLanguage] = useState<Language>('en');
  const [generatingImageId, setGeneratingImageId] = useState<number | null>(null);
  const [showSavedMsg, setShowSavedMsg] = useState(false);
  const [viewingImage, setViewingImage] = useState<string | null>(null);

  const t = translations[language];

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

  const handleManualSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setShowSavedMsg(true);
  };

  const handleGoalChange = useCallback((id: number, newGoal: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => p.id === id ? { ...p, goal: newGoal } : p)
    }));
  }, []);

  const handleDayLogChange = useCallback((id: number, dayIndex: number, text: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => 
        p.id === id 
          ? { ...p, days: p.days.map((d, i) => i === dayIndex ? { ...d, text } : d) } 
          : p
      )
    }));
  }, []);

  const handleDayToggle = useCallback((id: number, dayIndex: number) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p => 
        p.id === id 
          ? { ...p, days: p.days.map((d, i) => i === dayIndex ? { ...d, completed: !d.completed } : d) } 
          : p
      )
    }));
  }, []);

  const handleGenerateThemeImage = async (periodId: number) => {
    const period = state.periods.find(p => p.id === periodId);
    if (!period || !period.goal.trim()) {
      alert(t.alertGoalFirst);
      return;
    }

    if(!process.env.API_KEY) {
        alert(t.alertApiKey);
        return;
    }

    setGeneratingImageId(periodId);
    try {
      const imageData = await generateThemeImage(period.goal);
      if (imageData) {
        setState(prev => ({
            ...prev,
            periods: prev.periods.map(p => p.id === periodId ? { ...p, themeImage: imageData } : p)
        }));
      }
    } catch (error) {
      console.error(error);
      alert(t.alertGenError);
    } finally {
      setGeneratingImageId(null);
    }
  };

  const handleClearDailyPlan = useCallback((periodId: number) => {
    if (confirm(t.confirmClear)) {
      setState(prev => ({
        ...prev,
        periods: prev.periods.map(p => 
          p.id === periodId 
            ? { ...p, days: Array(DAYS_PER_PERIOD).fill({ text: '', completed: false }) } 
            : p
        )
      }));
    }
  }, [t.confirmClear]);

  const handleClearData = () => {
    if (confirm(t.confirmReset)) {
      localStorage.removeItem(STORAGE_KEY);
      // Reset to default state
      const today = new Date().toISOString().split('T')[0];
      setState({
        startDate: today,
        periods: Array.from({ length: TOTAL_PERIODS }, (_, i) => ({
            id: i + 1,
            goal: '',
            days: Array(DAYS_PER_PERIOD).fill({ text: '', completed: false })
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

    // Switch to list view if not already
    if (viewMode !== 'list') {
        setViewMode('list');
        // Need a timeout to allow render before scrolling
        setTimeout(() => {
             const element = document.getElementById(`period-${currentPeriodId}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    } else {
        const element = document.getElementById(`period-${currentPeriodId}`);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
  };
  
  const handleCalendarPeriodClick = (id: number) => {
      setViewMode('list');
      setTimeout(() => {
        const element = document.getElementById(`period-${id}`);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
  };

  // Helper to calculate start date for a specific period row
  const getPeriodStartDate = useCallback((globalStart: string, periodIndex: number) => {
    const d = new Date(globalStart);
    d.setDate(d.getDate() + (periodIndex * DAYS_PER_PERIOD));
    return d;
  }, []);

  const handleImageClick = useCallback((img: string) => {
    setViewingImage(img);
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
                <h1 className="text-xl font-bold text-slate-900 hidden sm:block">{t.title}</h1>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 ml-2">{t.beta}</span>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4">
                {/* Language Toggler */}
                <button
                    onClick={() => setLanguage(l => l === 'en' ? 'zh' : 'en')}
                    className="p-2 rounded-md text-slate-500 hover:text-brand-600 hover:bg-slate-100 transition-colors flex items-center gap-1"
                    title={language === 'en' ? "Switch to Chinese" : "Switch to English"}
                >
                    <Globe size={18} />
                    <span className="text-xs font-semibold">{language === 'en' ? 'EN' : '中'}</span>
                </button>

                {/* View Toggler */}
                <div className="flex bg-slate-100 p-1 rounded-lg">
                    <button 
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        title="List View"
                    >
                        <List size={18} />
                    </button>
                    <button 
                        onClick={() => setViewMode('calendar')}
                        className={`p-1.5 rounded-md transition-all ${viewMode === 'calendar' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        title="Calendar View"
                    >
                        <LayoutGrid size={18} />
                    </button>
                </div>

                <div className="hidden md:flex flex-col items-end">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{t.startDate}</span>
                    <input 
                        type="date" 
                        value={state.startDate}
                        onChange={(e) => updateState({ startDate: e.target.value })}
                        className="text-sm font-semibold text-slate-700 bg-transparent border-none p-0 focus:ring-0 text-right cursor-pointer hover:text-brand-600"
                    />
                </div>
                 
                 {/* Save Button */}
                <Button 
                    onClick={handleManualSave}
                    className="hidden md:flex bg-brand-600 text-white hover:bg-brand-700 border-transparent shadow-sm"
                    icon={<Save size={16} />}
                >
                    {t.savePlan}
                </Button>
                
                {/* Mobile Save Icon */}
                <button 
                    onClick={handleManualSave}
                    className="md:hidden p-2 text-brand-600 bg-brand-50 rounded-full hover:bg-brand-100 transition-colors"
                    title={t.savePlan}
                >
                    <Save size={20} />
                </button>

                 <Button 
                    variant="ghost"
                    onClick={handleClearData} 
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                    title={t.reset}
                 >
                    <RotateCcw size={18} />
                 </Button>

                 <Button 
                    variant="ghost" 
                    onClick={scrollToCurrentPeriod} 
                    title={t.jumpToToday}
                    className="md:hidden px-2"
                 >
                    <ArrowDown size={20} />
                 </Button>

                 <Button 
                    variant="ghost" 
                    onClick={scrollToCurrentPeriod} 
                    className="hidden md:inline-flex text-xs px-3"
                 >
                    {t.jumpToToday}
                 </Button>
            </div>
        </div>
        
        {/* Mobile Date Picker */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 bg-slate-50 flex justify-between items-center">
             <span className="text-xs font-semibold text-slate-500">{t.startDate}:</span>
             <input 
                type="date" 
                value={state.startDate}
                onChange={(e) => updateState({ startDate: e.target.value })}
                className="text-sm bg-transparent border-none p-0 focus:ring-0 text-slate-700"
            />
        </div>
      </header>

      {/* Save Confirmation Toast */}
      {showSavedMsg && (
        <div className="fixed top-20 right-4 md:right-8 bg-slate-900/90 text-white px-4 py-2.5 rounded-lg shadow-xl flex items-center animate-in fade-in slide-in-from-top-2 z-50 transition-all">
            <Check size={16} className="text-green-400 mr-2"/>
            <span className="text-sm font-medium">{t.planSaved}</span>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* The 360 Grid / Calendar */}
        <section>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-800">{t.roadmapTitle}</h2>
                <div className="text-sm text-slate-500">
                    <span className="font-bold text-brand-600">{(state.periods.filter(p => p.goal.trim()).length / 36 * 100).toFixed(0)}%</span> {t.planned}
                </div>
            </div>

            {viewMode === 'list' ? (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {state.periods.map((period, index) => (
                        <div id={`period-${period.id}`} key={period.id}>
                            <PeriodRow 
                                period={period}
                                startDate={getPeriodStartDate(state.startDate, index)}
                                onGoalChange={handleGoalChange}
                                onDayLogChange={handleDayLogChange}
                                onDayToggle={handleDayToggle}
                                onGenerateImage={handleGenerateThemeImage}
                                onClear={handleClearDailyPlan}
                                onImageClick={handleImageClick}
                                isGeneratingImage={generatingImageId === period.id}
                                isActive={currentPeriodId === period.id}
                                language={language}
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <CalendarView 
                    startDate={state.startDate} 
                    periods={state.periods} 
                    onPeriodClick={handleCalendarPeriodClick}
                    language={language}
                />
            )}
        </section>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 mt-12 text-center text-slate-500 text-sm">
        <p>{t.footer}</p>
      </footer>

      {/* Image Preview Modal */}
      {viewingImage && (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setViewingImage(null)}
        >
            <div 
                className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-2 animate-in fade-in zoom-in duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <button 
                    onClick={() => setViewingImage(null)}
                    className="absolute -top-3 -right-3 bg-white text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-full p-1.5 shadow-md border border-slate-100 transition-colors"
                >
                    <X size={20} />
                </button>
                <div className="aspect-square w-full bg-slate-50 rounded-xl overflow-hidden flex items-center justify-center">
                    <img src={viewingImage} alt="Goal Theme" className="w-full h-full object-contain" />
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
