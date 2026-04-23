import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Word } from '../store/useStore';
import { getAllWords } from '../lib/wordBank';
import { motion } from 'framer-motion';
import { Flame, BookOpen, Calendar as CalendarIcon, CheckCircle2, PenTool, RefreshCw, Star, AlertTriangle, Archive, Wand2, BarChart3, Sparkles, ChevronRight, Layers, FileText, Settings2, ShieldCheck, Database } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from 'date-fns';

export default function Home() {
  const navigate = useNavigate();
  const { currentStreak, totalLearned, checkInDates, isTodayCheckedIn, getTodayReviewWords, getNewWords, getWrongWords, getArchivedCount } = useStore();
  const checkedInToday = isTodayCheckedIn();
  const allWords = getAllWords() as Word[];
  
  // Dashboard stats
  const todayReviewCount = getTodayReviewWords(allWords).length;
  const todayNewCount = getNewWords(allWords, 10).length;
  const wrongCount = getWrongWords(allWords, 9999).length;
  const archivedCount = getArchivedCount();

  // Calendar logic
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Pad empty days at start of month to align with weekday (0 = Sunday)
  const startDayOfWeek = monthStart.getDay();
  const paddingDays = Array.from({ length: startDayOfWeek }).map((_, i) => `padding-${i}`);
  
  const allDays = [...paddingDays, ...daysInMonth];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="min-h-screen bg-slate-50 flex justify-center text-slate-800 font-sans"
    >
      <div className="w-full max-w-md bg-slate-50 min-h-screen flex flex-col shadow-2xl shadow-slate-200/50">
        
        {/* 一、顶部 Header */}
        <header className="flex items-center justify-between px-6 pt-8 pb-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">English Daily</h1>
            <p className="text-sm text-slate-500 font-medium mt-0.5">Keep growing, every day.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/wordbank')}
              className="h-10 w-10 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
              aria-label="词库/资料"
            >
              <Database className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate('/report')}
              className="h-10 w-10 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
              aria-label="学习报告"
            >
              <BarChart3 className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="px-6 flex flex-col gap-6 pb-12">
          {/* 二、今日核心概览区 */}
          <section className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              {/* Today's Tasks */}
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="bg-indigo-600 rounded-2xl p-5 shadow-lg shadow-indigo-200/50 flex flex-col justify-between relative overflow-hidden text-white"
              >
                <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-500 rounded-full opacity-50 blur-xl" />
                <div className="z-10 mb-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">Today's Tasks</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-4xl font-black leading-none">{todayReviewCount + todayNewCount}</span>
                    <span className="text-xs font-medium text-indigo-100 pb-1">words</span>
                  </div>
                </div>
                <div className="z-10 flex gap-3 text-xs font-medium text-indigo-100">
                  <div className="flex items-center gap-1"><RefreshCw className="w-3 h-3"/> {todayReviewCount} 复习</div>
                  <div className="flex items-center gap-1"><Star className="w-3 h-3"/> {todayNewCount} 新词</div>
                </div>
              </motion.div>

              {/* Day Streak */}
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden"
              >
                <div className="z-10 mb-4">
                  <div className="flex items-center gap-1.5 text-orange-500">
                    <Flame className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Day Streak</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-4xl font-black text-slate-800 leading-none">{currentStreak}</span>
                    <span className="text-xs font-medium text-slate-400 pb-1">days</span>
                  </div>
                </div>
                <div className="z-10 text-xs font-medium text-slate-400">
                  {checkedInToday ? "今日已打卡 🎉" : "今日待打卡"}
                </div>
              </motion.div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Total Learned */}
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between"
              >
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Learned</span>
                  <span className="text-xl font-black text-slate-800">{totalLearned} <span className="text-xs font-medium text-slate-400">words</span></span>
                </div>
                <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
                  <BookOpen className="w-4 h-4" />
                </div>
              </motion.div>

              {/* Wrong & Archived */}
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 flex flex-col justify-center gap-2"
              >
                <div className="flex items-center justify-between text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span className="text-[11px] font-bold">错题本</span>
                  </div>
                  <span className="text-sm font-black text-slate-800">{wrongCount}</span>
                </div>
                <div className="h-px w-full bg-slate-50" />
                <div className="flex items-center justify-between text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Archive className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[11px] font-bold">已归档</span>
                  </div>
                  <span className="text-sm font-black text-slate-700">{archivedCount}</span>
                </div>
              </motion.div>
            </div>
          </section>

          {/* 三、今日主行动区 */}
          <section className="relative">
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/study')}
              className={`
                w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg transition-all
                ${checkedInToday 
                  ? 'bg-slate-800 text-white shadow-slate-300 hover:bg-slate-900' 
                  : 'bg-indigo-600 text-white shadow-indigo-200 hover:bg-indigo-700'}
              `}
            >
              {checkedInToday ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  继续今日学习
                </>
              ) : (
                '开始今日打卡'
              )}
            </motion.button>
            <p className="text-center text-[11px] text-slate-400 mt-2.5 font-medium">
              {checkedInToday ? "完成今日任务后，可根据学情报告进行专项训练" : "每天只需几分钟，积少成多"}
            </p>
          </section>

          {/* 四、快捷训练区 */}
          <section>
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">专项训练</h2>
            <div className="grid grid-cols-2 gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/study?mode=practice')}
                className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 text-left hover:border-indigo-100 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-indigo-500 shrink-0">
                  <PenTool className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">专项做题</div>
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">词汇综合自测</div>
                </div>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/study?mode=wrong')}
                className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 text-left hover:border-rose-100 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-rose-500 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">错题特训</div>
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">攻克薄弱环节</div>
                </div>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/study?mode=collocation')}
                className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 text-left hover:border-teal-100 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-teal-500 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">固定搭配</div>
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">短语强化记忆</div>
                </div>
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate('/study?mode=confusion')}
                className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3 text-left hover:border-amber-100 transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-amber-500 shrink-0">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800">易混词</div>
                  <div className="text-[10px] text-slate-400 font-medium mt-0.5">精准辨析词义</div>
                </div>
              </motion.button>
            </div>
          </section>

          {/* 五、打卡概览区 */}
          <section className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">本月打卡</h2>
              <span className="text-xs font-bold text-slate-700">{format(today, 'MMM yyyy')}</span>
            </div>
            
            <div className="grid grid-cols-7 gap-y-2 gap-x-1">
              {/* Weekday headers */}
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <div key={i} className="text-center text-[10px] font-bold text-slate-300 mb-1">
                  {day}
                </div>
              ))}
              
              {/* Days */}
              {allDays.map((day, i) => {
                if (typeof day === 'string') {
                  return <div key={`padding-${i}`} className="aspect-square" />;
                }
                
                const dateStr = format(day, 'yyyy-MM-dd');
                const isCheckedIn = checkInDates.includes(dateStr);
                const isCurrentDay = isToday(day);
                
                return (
                  <div key={dateStr} className="flex justify-center items-center">
                    <div 
                      className={`
                        w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors
                        ${isCheckedIn ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-200' : 'text-slate-400'}
                        ${isCurrentDay && !isCheckedIn ? 'border border-indigo-300 text-indigo-600 bg-indigo-50' : ''}
                        ${!isCheckedIn && !isCurrentDay ? 'bg-slate-50' : ''}
                      `}
                    >
                      {format(day, 'd')}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 六、7天试学建议区 */}
          <section className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100/50">
            <h2 className="text-xs font-bold text-indigo-800 flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              7天试学建议
            </h2>
            <ul className="text-[11px] text-indigo-900/70 space-y-1.5 font-medium pl-5 list-disc marker:text-indigo-300">
              <li>点击右上角可切换至 Sample 词库（进度自动隔离）</li>
              <li>每天优先点击“开始今日打卡”建立学习记录</li>
              <li>完成打卡后，查看学情报告并根据建议进行专项特训</li>
            </ul>
          </section>

          {/* 七、开发者入口区 */}
          <section className="mt-4 pt-6 border-t border-slate-200/60">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">开发者与辅助工具</h2>
            <div className="flex flex-wrap justify-center gap-2">
              <button 
                onClick={() => navigate('/wordbank')}
                className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors flex items-center gap-1"
              >
                <Database className="w-3 h-3" />
                词库切换
              </button>
              <button 
                onClick={() => navigate('/data-check')}
                className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors flex items-center gap-1"
              >
                <ShieldCheck className="w-3 h-3" />
                数据体检
              </button>
              <button 
                onClick={() => navigate('/import')}
                className="px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors flex items-center gap-1"
              >
                <Settings2 className="w-3 h-3" />
                导入与复核
              </button>
            </div>
          </section>

        </div>
      </div>
    </motion.div>
  );
}