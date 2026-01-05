
import React, { memo } from 'react';
import { Period, Language } from '../types';
import { Trash2, Check, Loader2 } from 'lucide-react';
import { Button } from './Button';

interface PeriodRowProps {
  period: Period;
  startDate: Date;
  onGoalChange: (id: number, newGoal: string) => void;
  onDayLogChange: (id: number, dayIndex: number, text: string) => void;
  onDayToggle: (id: number, dayIndex: number) => void;
  onGenerateImage: (id: number) => void;
  onClear: (id: number) => void;
  onImageClick: (img: string) => void;
  isGeneratingImage: boolean;
  isActive: boolean;
  language: Language;
}

const translations = {
  en: {
    placeholder: "What do you want to achieve?",
    create: "Create",
    clear: "Clear",
    dayPrefix: "D",
    daySuffix: ""
  },
  zh: {
    placeholder: "您想要实现什么目标？",
    create: "生成",
    clear: "清空",
    dayPrefix: "",
    daySuffix: "日"
  }
};

const PeriodRow: React.FC<PeriodRowProps> = ({ 
  period, 
  startDate, 
  onGoalChange, 
  onDayLogChange,
  onDayToggle,
  onGenerateImage,
  onClear,
  onImageClick,
  isGeneratingImage,
  isActive,
  language
}) => {
  const t = translations[language];

  // Calculate end date for this period (start + 9 days)
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 9);

  const hasContent = period.days.some(day => day.text.trim().length > 0);

  return (
    <div className={`group relative bg-white border border-slate-200 rounded-lg shadow-sm mb-4 overflow-hidden transition-all duration-300 ${isActive ? 'ring-2 ring-brand-500 shadow-md' : 'hover:shadow-md'}`}>
      
      {/* Header / Summary Strip - Single simplified row */}
      <div className="flex items-center bg-white p-3 gap-3">
        
        {/* Period Info (Circle) - Acts as the icon for the row */}
        <div className="flex-shrink-0">
            <div 
                onClick={() => period.themeImage && onImageClick(period.themeImage)}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold overflow-hidden shadow-sm border border-slate-200 transition-transform ${period.themeImage ? 'cursor-pointer hover:scale-110 hover:shadow-md' : ''} ${isActive && !period.themeImage ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}
            >
                {isGeneratingImage ? (
                   <Loader2 size={16} className="animate-spin text-slate-500" />
                ) : period.themeImage ? (
                    <img src={period.themeImage} alt="Goal Emoji" className="w-full h-full object-cover" />
                ) : (
                    period.id
                )}
            </div>
        </div>

        {/* Goal Input Area */}
        <div className="flex-grow flex items-center relative">
            <input 
                type="text" 
                value={period.goal}
                onChange={(e) => onGoalChange(period.id, e.target.value)}
                placeholder={t.placeholder}
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 text-base font-medium p-0 pr-20"
            />
             {/* Create Button - Inline */}
             {period.goal && (
                 <button 
                    onClick={() => onGenerateImage(period.id)}
                    disabled={isGeneratingImage}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-xs font-medium transition-colors bg-brand-50 text-brand-700 hover:bg-brand-100"
                    title="Confirm & Generate Icon"
                >
                    {isGeneratingImage ? <Loader2 size={14} className="animate-spin" /> : <span className="flex items-center gap-1">{t.create} <Check size={12}/></span>}
                </button>
             )}
        </div>

        {/* Actions: Clear */}
         {hasContent && (
            <div className="flex-shrink-0 border-l border-slate-100 pl-3">
                <Button
                    variant="ghost"
                    className="h-8 w-8 p-0 rounded-full hover:bg-red-50 text-slate-400 hover:text-red-500"
                    onClick={() => onClear(period.id)}
                    title={t.clear}
                >
                    <Trash2 size={16} />
                </Button>
            </div>
         )}

      </div>

      {/* Days Grid - Scrollable on mobile */}
      <div className="overflow-x-auto custom-scrollbar border-t border-slate-50">
        <div className="flex min-w-[800px] divide-x divide-slate-100">
            {period.days.map((dayPlan, index) => {
                const dayDate = new Date(startDate);
                dayDate.setDate(startDate.getDate() + index);
                const isToday = new Date().toDateString() === dayDate.toDateString();

                return (
                    <div key={index} className={`flex-1 min-w-[80px] flex flex-col ${isToday ? 'bg-blue-50/30' : ''}`}>
                        <div className="px-2 py-1.5 flex items-center justify-between border-b border-slate-50 bg-white sticky top-0 z-10">
                            <div className="text-[10px] uppercase font-bold text-slate-400">
                                {t.dayPrefix}{index + 1}{t.daySuffix} <span className="font-normal opacity-50 ml-1">{dayDate.getDate()}</span>
                            </div>
                            <input 
                                type="checkbox"
                                checked={dayPlan.completed}
                                onChange={() => onDayToggle(period.id, index)}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                            />
                        </div>
                        <textarea
                            value={dayPlan.text}
                            onChange={(e) => onDayLogChange(period.id, index, e.target.value)}
                            className={`w-full h-24 p-2 text-xs resize-none border-none focus:ring-inset focus:ring-2 focus:ring-brand-500/50 bg-transparent transition-all
                                ${isToday ? 'text-brand-900' : 'text-slate-600'}
                                ${dayPlan.completed ? 'line-through opacity-50 text-slate-400' : ''}
                            `}
                            placeholder="..."
                        />
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};

// Memoize to prevent re-rendering all rows when one changes
export default memo(PeriodRow);
