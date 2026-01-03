import React, { memo } from 'react';
import { Period } from '../types';
import { Calendar, Target, Ruler, Sparkles } from 'lucide-react';
import { Button } from './Button';

interface PeriodRowProps {
  period: Period;
  startDate: Date;
  onGoalChange: (id: number, newGoal: string) => void;
  onMetricChange: (id: number, newMetric: string) => void;
  onDayLogChange: (id: number, dayIndex: number, text: string) => void;
  onAutoFill: (id: number) => void;
  isGenerating: boolean;
  isActive: boolean;
}

const PeriodRow: React.FC<PeriodRowProps> = ({ 
  period, 
  startDate, 
  onGoalChange, 
  onMetricChange,
  onDayLogChange,
  onAutoFill,
  isGenerating,
  isActive
}) => {
  // Calculate end date for this period (start + 9 days)
  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 9);

  const formatDate = (d: Date) => {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
  };

  return (
    <div className={`group relative bg-white border border-slate-200 rounded-lg shadow-sm mb-4 overflow-hidden transition-all duration-300 ${isActive ? 'ring-2 ring-brand-500 shadow-md' : 'hover:shadow-md'}`}>
      
      {/* Header / Summary Strip */}
      <div className="flex flex-col lg:flex-row items-stretch border-b border-slate-100 bg-slate-50/50">
        
        {/* Period Info */}
        <div className="flex items-center p-3 w-full lg:w-48 flex-shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-100/50 text-slate-600">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mr-3 ${isActive ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {period.id}
            </div>
            <div className="flex flex-col text-xs">
                <span className="font-semibold text-slate-700">Period {period.id}</span>
                <span className="text-slate-500 flex items-center gap-1">
                    <Calendar size={10} />
                    {formatDate(startDate)} - {formatDate(endDate)}
                </span>
            </div>
        </div>

        {/* Inputs Container */}
        <div className="flex-grow flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
            
            {/* Goal Input */}
            <div className="flex-grow p-2 md:p-3 flex items-center">
                <Target className="text-brand-500 mr-2 flex-shrink-0" size={18} />
                <div className="flex-grow">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Objective</label>
                    <input 
                        type="text" 
                        value={period.goal}
                        onChange={(e) => onGoalChange(period.id, e.target.value)}
                        placeholder="What do you want to achieve?"
                        className="w-full bg-transparent border-none focus:ring-0 text-slate-800 placeholder-slate-400 text-sm font-medium p-0"
                    />
                </div>
            </div>

            {/* Metric Input */}
            <div className="w-full sm:w-1/3 lg:w-1/4 p-2 md:p-3 flex items-center bg-slate-50/30">
                <Ruler className="text-slate-400 mr-2 flex-shrink-0" size={16} />
                 <div className="flex-grow">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Measurable Metric</label>
                    <input 
                        type="text" 
                        value={period.metric}
                        onChange={(e) => onMetricChange(period.id, e.target.value)}
                        placeholder="e.g. 5kg, 10 pages..."
                        className="w-full bg-transparent border-none focus:ring-0 text-slate-600 placeholder-slate-400 text-sm p-0"
                    />
                </div>
            </div>

            {/* Auto-fill Action */}
             <div className="p-2 flex items-center justify-center bg-slate-100/30 sm:w-14">
                <Button 
                    variant="ghost" 
                    className={`p-2 h-auto text-brand-600 hover:text-brand-700 hover:bg-brand-50 ${!period.goal ? 'opacity-50 cursor-not-allowed' : ''}`}
                    onClick={() => onAutoFill(period.id)}
                    isLoading={isGenerating}
                    disabled={!period.goal || isGenerating}
                    title="Auto-fill daily plan with AI"
                >
                    {!isGenerating && <Sparkles size={16} />}
                </Button>
            </div>

        </div>
      </div>

      {/* Days Grid - Scrollable on mobile */}
      <div className="overflow-x-auto custom-scrollbar">
        <div className="flex min-w-[800px] divide-x divide-slate-100">
            {period.days.map((log, index) => {
                const dayDate = new Date(startDate);
                dayDate.setDate(startDate.getDate() + index);
                const isToday = new Date().toDateString() === dayDate.toDateString();

                return (
                    <div key={index} className={`flex-1 min-w-[80px] flex flex-col ${isToday ? 'bg-blue-50/30' : ''}`}>
                        <div className="px-2 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-50 text-center bg-white sticky top-0">
                            Day {index + 1} <span className="font-normal opacity-50 ml-1">{dayDate.getDate()}</span>
                        </div>
                        <textarea
                            value={log}
                            onChange={(e) => onDayLogChange(period.id, index, e.target.value)}
                            className={`w-full h-24 p-2 text-xs resize-none border-none focus:ring-inset focus:ring-2 focus:ring-brand-500/50 bg-transparent ${isToday ? 'text-brand-900' : 'text-slate-600'}`}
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
