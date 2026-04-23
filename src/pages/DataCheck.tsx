import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertTriangle, XCircle, Database } from 'lucide-react';
import { processWordEntry, RawWordEntry, ValidationResult, NormalizedWordEntry } from '../lib/wordPipeline';
import { getAllWords } from '../lib/wordBank';

type ReportItem = {
  raw: RawWordEntry;
  word: NormalizedWordEntry;
  validation: ValidationResult;
};

export default function DataCheck() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'invalid' | 'warning' | 'valid'>('all');

  const reports: ReportItem[] = useMemo(() => {
    return (getAllWords() as RawWordEntry[]).map(raw => ({
      raw,
      ...processWordEntry(raw)
    }));
  }, []);

  const invalidCount = reports.filter(r => r.validation.status === 'invalid').length;
  const warningCount = reports.filter(r => r.validation.status === 'warning').length;
  const validCount = reports.filter(r => r.validation.status === 'valid').length;

  const displayList = reports.filter(r => filter === 'all' || r.validation.status === filter);

  return (
    <div className="min-h-screen bg-slate-50 flex justify-center">
      <div className="w-full max-w-4xl bg-slate-50 min-h-screen px-6 py-8 flex flex-col gap-6 shadow-2xl shadow-slate-200/50">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-200 transition-colors">
              <ArrowLeft className="w-6 h-6 text-slate-700" />
            </button>
            <div className="flex items-center gap-2">
              <Database className="w-6 h-6 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-800">词库数据检验器</h1>
            </div>
          </div>
          <div className="text-sm text-slate-500 font-medium">总词汇量: {reports.length}</div>
        </header>

        {/* Dashboard Tabs */}
        <section className="grid grid-cols-4 gap-4">
          <button onClick={() => setFilter('all')} className={`p-4 rounded-2xl flex flex-col items-center justify-center transition-all ${filter === 'all' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-600 hover:bg-slate-50'}`}>
            <span className="text-sm font-bold uppercase tracking-wider opacity-80">All</span>
            <span className="text-3xl font-black mt-1">{reports.length}</span>
          </button>
          <button onClick={() => setFilter('invalid')} className={`p-4 rounded-2xl flex flex-col items-center justify-center transition-all ${filter === 'invalid' ? 'bg-rose-600 text-white shadow-lg' : 'bg-white border border-rose-100 text-rose-600 hover:bg-rose-50'}`}>
            <div className="flex items-center gap-1 opacity-80">
              <XCircle className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">Invalid</span>
            </div>
            <span className="text-3xl font-black mt-1">{invalidCount}</span>
          </button>
          <button onClick={() => setFilter('warning')} className={`p-4 rounded-2xl flex flex-col items-center justify-center transition-all ${filter === 'warning' ? 'bg-amber-500 text-white shadow-lg' : 'bg-white border border-amber-100 text-amber-600 hover:bg-amber-50'}`}>
            <div className="flex items-center gap-1 opacity-80">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">Warning</span>
            </div>
            <span className="text-3xl font-black mt-1">{warningCount}</span>
          </button>
          <button onClick={() => setFilter('valid')} className={`p-4 rounded-2xl flex flex-col items-center justify-center transition-all ${filter === 'valid' ? 'bg-green-600 text-white shadow-lg' : 'bg-white border border-green-100 text-green-600 hover:bg-green-50'}`}>
            <div className="flex items-center gap-1 opacity-80">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">Valid</span>
            </div>
            <span className="text-3xl font-black mt-1">{validCount}</span>
          </button>
        </section>

        {/* List */}
        <section className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 bg-slate-50 border-b border-slate-100 text-sm font-bold text-slate-500 flex justify-between">
            <span>当前视图: {filter.toUpperCase()}</span>
            <span>显示 {displayList.length} 条</span>
          </div>
          <div className="p-4 flex-1 overflow-y-auto space-y-3 max-h-[60vh]">
            {displayList.map((r, i) => (
              <div key={i} className={`p-4 rounded-2xl border-l-4 ${r.validation.status === 'invalid' ? 'border-rose-500 bg-rose-50/30' : (r.validation.status === 'warning' ? 'border-amber-400 bg-amber-50/30' : 'border-green-500 bg-slate-50')}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-slate-800">{r.word.word || '(无单词)'}</span>
                    <span className="text-xs font-mono text-slate-400">#{r.word.id}</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-md ${r.validation.status === 'invalid' ? 'bg-rose-100 text-rose-700' : (r.validation.status === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700')}`}>
                    {r.validation.status.toUpperCase()}
                  </span>
                </div>
                
                {r.validation.errors.length > 0 && (
                  <div className="text-sm text-rose-600 mb-1">
                    <strong>致命错误:</strong> {r.validation.errors.join('；')}
                  </div>
                )}
                {r.validation.warnings.length > 0 && (
                  <div className="text-sm text-amber-600">
                    <strong>改进建议:</strong>
                    <ul className="list-disc pl-4 mt-1 space-y-1">
                      {r.validation.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {r.validation.status === 'valid' && (
                  <div className="text-sm text-green-600">数据格式标准，具备出全题型能力。</div>
                )}
              </div>
            ))}
            {displayList.length === 0 && (
              <div className="text-center py-10 text-slate-400 font-medium">
                当前视图没有数据
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
