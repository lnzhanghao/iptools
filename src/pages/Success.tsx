import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { motion } from 'framer-motion';
import { Award, ArrowRight, Share2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { format } from 'date-fns';

export default function Success() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentStreak, totalLearned } = useStore();
  const searchParams = new URLSearchParams(location.search);
  const mode = searchParams.get('mode') || 'study';

  useEffect(() => {
    // Trigger confetti
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#4f46e5', '#818cf8', '#c7d2fe']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#4f46e5', '#818cf8', '#c7d2fe']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    
    frame();
  }, []);

  let title = '学习完成！';
  let subtitle = '本轮任务已完成';
  let primaryLabel = '返回首页';
  let primaryAction = () => navigate('/');
  let secondaryLabel: string | null = '查看报告';
  let secondaryAction: (() => void) | null = () => navigate('/report');
  let extraLabel: string | null = '继续做题巩固';
  let extraAction: (() => void) | null = () => navigate('/study?mode=practice');

  if (mode === 'study') {
    title = '打卡成功！';
    subtitle = '今日学习已完成';
  } else if (mode === 'practice') {
    title = '专项完成！';
    subtitle = '已完成本轮专项做题';
  } else if (mode === 'wrong') {
    title = '特训完成！';
    subtitle = '已完成本轮错题特训';
  } else if (mode === 'collocation') {
    title = '专项完成！';
    subtitle = '已完成本轮固定搭配训练';
    extraAction = () => navigate('/study?mode=collocation');
  } else if (mode === 'confusion') {
    title = '专项完成！';
    subtitle = '已完成本轮易混词训练';
    extraAction = () => navigate('/study?mode=confusion');
  } else if (mode === 'knowledge') {
    title = '复训完成！';
    subtitle = '已完成本轮知识点复训';
    primaryLabel = '返回报告';
    primaryAction = () => navigate('/report');
    secondaryLabel = '返回首页';
    secondaryAction = () => navigate('/');
    extraLabel = '继续复训';
    extraAction = () => navigate('/study?mode=knowledge');
  }

  return (
    <div className="min-h-screen bg-slate-900 flex justify-center overflow-hidden">
      <div className="w-full max-w-md flex flex-col justify-center items-center px-6 relative">
        
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 100 }}
          className="w-full bg-white rounded-[2rem] p-8 shadow-2xl shadow-indigo-500/20 text-center relative overflow-hidden"
        >
          {/* Decorative background circle */}
          <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-indigo-50 to-white -z-10" />

          <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Award className="w-12 h-12 text-indigo-600" />
          </div>

          <h1 className="text-3xl font-black text-slate-800 mb-2">{title}</h1>
          <p className="text-slate-500 font-medium mb-8">{subtitle}</p>

          <div className="bg-slate-50 rounded-2xl p-6 grid grid-cols-2 gap-4 mb-8">
            <div className="text-center">
              <span className="block text-4xl font-black text-orange-500 mb-1">{currentStreak}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">连续打卡 (天)</span>
            </div>
            <div className="text-center border-l border-slate-200">
              <span className="block text-4xl font-black text-blue-500 mb-1">{totalLearned}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">累计词汇</span>
            </div>
          </div>

          <div className="text-xs text-slate-400 font-medium flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-px bg-slate-200" />
            {format(new Date(), 'yyyy-MM-dd')}
            <div className="w-8 h-px bg-slate-200" />
          </div>
        </motion.div>

        <div className="w-full grid grid-cols-2 gap-4 mt-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              // Mock share functionality
              alert('分享海报生成成功！(Mock)');
            }}
            className="py-4 rounded-2xl font-bold text-slate-700 bg-slate-200 hover:bg-slate-300 transition-colors flex items-center justify-center gap-2"
          >
            <Share2 className="w-5 h-5" />
            分享
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={primaryAction}
            className="py-4 rounded-2xl font-bold text-white bg-slate-800 hover:bg-slate-700 transition-colors shadow-lg flex items-center justify-center gap-2"
          >
            {primaryLabel}
          </motion.button>

          {secondaryLabel && secondaryAction && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={secondaryAction}
              className="py-4 rounded-2xl font-bold text-slate-700 bg-slate-200 hover:bg-slate-300 transition-colors flex items-center justify-center gap-2"
            >
              {secondaryLabel}
            </motion.button>
          )}

          {extraLabel && extraAction && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={extraAction}
              className="col-span-2 py-4 rounded-2xl font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2"
            >
              {extraLabel}
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          )}
        </div>

      </div>
    </div>
  );
}
