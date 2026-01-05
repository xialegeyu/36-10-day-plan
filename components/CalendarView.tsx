
import React, { useMemo } from 'react';
import { Period, Language } from '../types';
import { Check } from 'lucide-react';

interface CalendarViewProps {
  startDate: string;
  periods: Period[];
  onPeriodClick: (id: number) => void;
  language: Language;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ startDate, periods, onPeriodClick, language }) => {
  // Helper to work with local dates to avoid timezone off-by-one issues
  const getLocalDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  const start = getLocalDate(startDate);
  
  // Generate 13 months to ensure we cover the full 360 days (approx 12 months)
  const months = useMemo(() => {
    const ms = [];
    for (let i = 0; i < 13; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      ms.push(d);
    }
    return ms;
  }, [startDate]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500">
      {months.map((monthDate, i) => (
        <MonthCard 
            key={i} 
            monthDate={monthDate} 
            planStartDate={start} 
            periods={periods} 
            onPeriodClick={onPeriodClick}
            language={language}
        />
      ))}
    </div>
  );
};

const MonthCard: React.FC<{
  monthDate: Date;
  planStartDate: Date;
  periods: Period[];
  onPeriodClick: (id: number) => void;
  language: Language;
}> = ({ monthDate, planStartDate, periods, onPeriodClick, language }) => {
  const monthName = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'zh-CN', { month: 'long', year: 'numeric' }).format(monthDate);
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const startDayOfWeek = monthDate.getDay(); // 0 = Sunday

  // Generate array of days to render
  const days = [];
  
  // Empty slots for days before start of month
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }
  
  // Actual days
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(monthDate.getFullYear(), monthDate.getMonth(), i));
  }

  const getDayInfo = (date: Date) => {
    // Calculate difference in days from plan start
    const diffTime = date.getTime() - planStartDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 0 && diffDays < 360) {
        const periodIndex = Math.floor(diffDays / 10);
        const dayInPeriod = (diffDays % 10) + 1;
        return {
            period: periods[periodIndex],
            periodIndex,
            dayInPeriod
        };
    }
    return null;
  };

  const weekdays = language === 'en' 
    ? ["S", "M", "T", "W", "T", "F", "S"]
    : ["日", "一", "二", "三", "四", "五", "六"];

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-full">
      <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 font-semibold text-sm text-slate-700">
        {monthName}
      </div>
      <div className="grid grid-cols-7 text-center text-[10px] text-slate-400 font-medium border-b border-slate-100 bg-white">
        {weekdays.map((d, i) => (
            <div key={i} className="py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 flex-grow bg-slate-50/30 auto-rows-fr">
        {days.map((date, idx) => {
            if (!date) return <div key={`empty-${idx}`} className="min-h-[100px] bg-slate-50/50 border-b border-slate-50"></div>;
            
            const info = getDayInfo(date);
            const isToday = new Date().toDateString() === date.toDateString();
            
            let bgClass = "bg-white";
            let textClass = "text-slate-700";
            let borderClass = "border-slate-100";
            const dayPlan = info ? info.period.days[info.dayInPeriod - 1] : null;

            if (info) {
                // Alternating colors for periods to help visually distinguish blocks
                const isEvenPeriod = info.period.id % 2 === 0;
                bgClass = isEvenPeriod ? "bg-slate-50/50" : "bg-white";
            } else {
                textClass = "text-slate-300";
            }

            return (
                <div 
                    key={idx} 
                    className={`
                        relative min-h-[100px] border-b border-r ${borderClass} ${bgClass} p-1.5 flex flex-col gap-1
                        ${info ? 'cursor-pointer hover:bg-brand-50 transition-colors' : ''}
                        ${isToday ? 'ring-inset ring-2 ring-brand-400 z-10' : ''}
                    `}
                    onClick={() => info && onPeriodClick(info.period.id)}
                    title={info?.period.goal ? `Period ${info.period.id}: ${info.period.goal}` : ''}
                >
                    {/* Header: Date and Checkmark */}
                    <div className="flex justify-between items-start">
                        <span className={`text-[10px] leading-none font-medium ${isToday ? 'text-brand-600 font-bold' : textClass}`}>
                            {date.getDate()}
                        </span>
                         {dayPlan?.completed && (
                            <div className="bg-green-100 text-green-600 rounded-full p-0.5">
                                <Check size={10} strokeWidth={4} />
                            </div>
                        )}
                    </div>
                    
                    {info && (
                        <div className="flex-grow flex flex-col gap-1 overflow-hidden">
                             {/* Period Label & Goal on Day 1 */}
                            {info.dayInPeriod === 1 && (
                                <div className="bg-slate-900 text-white text-[9px] px-1.5 py-0.5 rounded-sm shadow-sm leading-tight mb-0.5">
                                    <span className="font-bold opacity-75 mr-1">P{info.period.id}</span>
                                    <span className="font-medium">{info.period.goal || (language === 'en' ? 'No Goal' : '未设定')}</span>
                                </div>
                            )}

                            {/* Daily Task Text */}
                            {dayPlan?.text && (
                                <p className={`text-[9px] leading-tight line-clamp-4 break-words ${dayPlan.completed ? 'line-through text-slate-400' : 'text-slate-600'}`}>
                                    {dayPlan.text}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            );
        })}
      </div>
    </div>
  );
};
