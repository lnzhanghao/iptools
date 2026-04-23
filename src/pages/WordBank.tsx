import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Database } from 'lucide-react';
import { getWordBankId, setWordBankId, WordBankId } from '../lib/wordBank';

export default function WordBank() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<WordBankId>(() => getWordBankId());

  const apply = (id: WordBankId) => {
    setWordBankId(id);
    setSelected(id);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex justify-center">
      <div className="w-full max-w-md bg-slate-50 min-h-screen px-6 py-8 flex flex-col gap-6 shadow-2xl shadow-slate-200/50">
        <header className="flex items-center justify-between mt-4">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-800">样本词库切换</h1>
          </div>
          <div className="w-10" />
        </header>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="text-sm font-bold text-slate-700 mb-4">当前词库：{selected}</div>
          <div className="space-y-3">
            <button
              onClick={() => apply('default')}
              className={`w-full py-3 rounded-2xl font-bold border transition-colors ${selected === 'default' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
            >
              default（src/data/words.json）
            </button>
            <button
              onClick={() => apply('sample100')}
              className={`w-full py-3 rounded-2xl font-bold border transition-colors ${selected === 'sample100' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
            >
              sample100（src/data/words.sample100.json）
            </button>
            <button
              onClick={() => apply('sample300')}
              className={`w-full py-3 rounded-2xl font-bold border transition-colors ${selected === 'sample300' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
            >
              sample300（src/data/words.sample300.json）
            </button>
          </div>
          <div className="text-xs text-slate-500 mt-4 leading-relaxed">
            切换后，学习页/报告页/体检中心会使用新的词库数据。<br/>
            <strong>进度隔离说明：</strong>各个样本词库的学习进度互相独立（自动分配 vocabulary-app-state-v3[-id] 缓存键）。这能确保你的原版词库进度不被试学污染。
          </div>
        </section>
      </div>
    </div>
  );
}

