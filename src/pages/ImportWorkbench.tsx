import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, UploadCloud, Edit2, Save, X, AlertTriangle, XCircle, CheckCircle2, Wand2, Sparkles, RotateCcw } from 'lucide-react';
import { processWordEntry, fillMissingFields, generateWordDraftContent, RawWordEntry, ValidationResult, NormalizedWordEntry } from '../lib/wordPipeline';

type ImportItem = {
  raw: RawWordEntry;
  word: NormalizedWordEntry;
  validation: ValidationResult;
};

export default function ImportWorkbench() {
  const navigate = useNavigate();
  const [jsonInput, setJsonInput] = useState('');
  const [entries, setEntries] = useState<ImportItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'invalid' | 'warning' | 'valid' | 'missing-example' | 'missing-context' | 'missing-collocation' | 'auto-filled'>('all');
  
  // Edit state
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<RawWordEntry>({});
  const [autoFilledKeys, setAutoFilledKeys] = useState<string[]>([]);
  const [draftKeys, setDraftKeys] = useState<string[]>([]);
  const [originalForm, setOriginalForm] = useState<RawWordEntry>({});

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const rawArray = Array.isArray(parsed) ? parsed : [parsed];
      const processed = rawArray.map((raw: RawWordEntry) => {
        const { word, validation } = processWordEntry(raw);
        return { raw, word, validation };
      });
      setEntries(processed);
      setJsonInput('');
      setFilter('all');
    } catch (e: any) {
      alert('JSON 解析失败，请检查格式: ' + e.message);
    }
  };

  const handleExport = (type: 'usable' | 'valid' | 'warning' | 'invalid') => {
    const exportable = entries
      .filter(e => {
        if (type === 'usable') return e.validation.status !== 'invalid';
        return e.validation.status === type;
      })
      .map(e => e.word);
    
    if (exportable.length === 0) {
      alert('没有可导出的数据');
      return;
    }

    const dataStr = JSON.stringify(exportable, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exported_${type}_words_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBatchFill = () => {
    const newEntries = entries.map(item => {
      // 只处理需要修补的
      if (item.validation.status === 'valid') return item;
      const { filled } = fillMissingFields(item.raw);
      const { word, validation } = processWordEntry(filled);
      return { raw: filled, word, validation };
    });
    setEntries(newEntries);
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditForm(entries[index].raw); // Use raw word to preserve user intent
    setOriginalForm(entries[index].raw);
    setAutoFilledKeys([]);
    setDraftKeys([]);
  };

  const handleSingleFill = () => {
    const { filled, autoFilledKeys: newKeys } = fillMissingFields(editForm);
    setEditForm(filled);
    setAutoFilledKeys(prev => Array.from(new Set([...prev, ...newKeys])));
  };

  const handleGenerateDraft = () => {
    const { draft, generatedKeys } = generateWordDraftContent(editForm);
    setEditForm(draft);
    setDraftKeys(prev => Array.from(new Set([...prev, ...generatedKeys])));
  };

  const handleRevert = () => {
    setEditForm(originalForm);
    setAutoFilledKeys([]);
    setDraftKeys([]);
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditForm({});
    setAutoFilledKeys([]);
    setDraftKeys([]);
  };

  const saveEdit = () => {
    if (editingIndex === null) return;
    
    const { word, validation } = processWordEntry(editForm);
    const newEntries = [...entries];
    newEntries[editingIndex] = {
      raw: editForm,
      word,
      validation
    };
    
    setEntries(newEntries);
    setEditingIndex(null);
    setEditForm({});
  };

  const displayList = entries.filter(e => {
    if (filter === 'all') return true;
    if (filter === 'invalid' || filter === 'warning' || filter === 'valid') return e.validation.status === filter;
    
    if (filter === 'missing-example') return !e.raw.example;
    if (filter === 'missing-context') return !e.raw.readingContext;
    if (filter === 'missing-collocation') return !e.raw.collocations || e.raw.collocations.length === 0;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 flex justify-center">
      <div className="w-full max-w-5xl bg-slate-50 min-h-screen px-6 py-8 flex flex-col gap-6 shadow-2xl shadow-slate-200/50">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-200 transition-colors">
              <ArrowLeft className="w-6 h-6 text-slate-700" />
            </button>
            <div className="flex items-center gap-2">
              <UploadCloud className="w-6 h-6 text-indigo-600" />
              <h1 className="text-xl font-bold text-slate-800">词库导入与复核工作台</h1>
            </div>
          </div>
          {entries.length > 0 && (
            <div className="flex items-center gap-2">
              <button onClick={() => handleExport('usable')} className="flex items-center gap-1 bg-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-bold shadow-md hover:bg-indigo-700 transition-colors"><Download className="w-3 h-3" /> 导出可用</button>
              <button onClick={() => handleExport('valid')} className="flex items-center gap-1 bg-green-600 text-white px-3 py-2 rounded-lg text-xs font-bold shadow-md hover:bg-green-700 transition-colors"><Download className="w-3 h-3" /> 仅 Valid</button>
              <button onClick={() => handleExport('warning')} className="flex items-center gap-1 bg-amber-500 text-white px-3 py-2 rounded-lg text-xs font-bold shadow-md hover:bg-amber-600 transition-colors"><Download className="w-3 h-3" /> 仅 Warning</button>
              <button onClick={() => handleExport('invalid')} className="flex items-center gap-1 bg-rose-600 text-white px-3 py-2 rounded-lg text-xs font-bold shadow-md hover:bg-rose-700 transition-colors"><Download className="w-3 h-3" /> 仅 Invalid</button>
            </div>
          )}
        </header>

        {/* Import Section */}
        {entries.length === 0 && (
          <section className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <h2 className="text-sm font-bold text-slate-700 mb-3">粘贴需校验的 JSON 数据 (数组格式)</h2>
            <textarea 
              value={jsonInput}
              onChange={e => setJsonInput(e.target.value)}
              placeholder='[ { "word": "abandon", "meaning": "v. 放弃" } ]'
              className="w-full h-64 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
            />
            <button 
              onClick={handleImport}
              disabled={!jsonInput.trim()}
              className="mt-4 w-full py-3 bg-indigo-600 text-white rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors"
            >
              解析并校验
            </button>
          </section>
        )}

        {/* Workbench Section */}
        {entries.length > 0 && (
          <section className="flex-1 flex flex-col gap-4">
            
            {/* Filters */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${filter === 'all' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
                    全部 ({entries.length})
                  </button>
                  <button onClick={() => setFilter('invalid')} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1 transition-colors ${filter === 'invalid' ? 'bg-rose-600 text-white' : 'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50'}`}>
                    <XCircle className="w-4 h-4" /> 致命错误 ({entries.filter(e => e.validation.status === 'invalid').length})
                  </button>
                  <button onClick={() => setFilter('warning')} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1 transition-colors ${filter === 'warning' ? 'bg-amber-500 text-white' : 'bg-white text-amber-600 border border-amber-200 hover:bg-amber-50'}`}>
                    <AlertTriangle className="w-4 h-4" /> 待完善 ({entries.filter(e => e.validation.status === 'warning').length})
                  </button>
                  <button onClick={() => setFilter('valid')} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-1 transition-colors ${filter === 'valid' ? 'bg-green-600 text-white' : 'bg-white text-green-600 border border-green-200 hover:bg-green-50'}`}>
                    <CheckCircle2 className="w-4 h-4" /> 随时可用 ({entries.filter(e => e.validation.status === 'valid').length})
                  </button>
                </div>
                <button 
                  onClick={handleBatchFill} 
                  className="flex items-center gap-1 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors border border-indigo-200 shrink-0"
                >
                  <Wand2 className="w-4 h-4" /> 一键补齐缺失字段
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setFilter('missing-example')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${filter === 'missing-example' ? 'bg-slate-200 text-slate-800' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>缺例句 ({entries.filter(e => !e.raw.example).length})</button>
                <button onClick={() => setFilter('missing-context')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${filter === 'missing-context' ? 'bg-slate-200 text-slate-800' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>缺语境短文 ({entries.filter(e => !e.raw.readingContext).length})</button>
                <button onClick={() => setFilter('missing-collocation')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${filter === 'missing-collocation' ? 'bg-slate-200 text-slate-800' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>缺固定搭配 ({entries.filter(e => !e.raw.collocations || e.raw.collocations.length === 0).length})</button>
              </div>
            </div>

            {/* Entries List */}
            <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-y-auto max-h-[70vh] p-4 space-y-3">
              {displayList.map((item, i) => {
                // Find actual index in original array
                const actualIndex = entries.findIndex(e => e === item);
                const isEditing = editingIndex === actualIndex;

                if (isEditing) {
                  return (
                    <div key={i} className="p-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/30">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-indigo-800">编辑词条: {editForm.word || '新词条'}</h3>
                        <div className="flex gap-2">
                          <button onClick={handleGenerateDraft} className="flex items-center gap-1 bg-amber-50 text-amber-600 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-amber-100 transition-colors"><Sparkles className="w-4 h-4" /> 智能草稿</button>
                          <button onClick={handleSingleFill} className="flex items-center gap-1 bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors"><Wand2 className="w-4 h-4" /> 占位补齐</button>
                          <button onClick={handleRevert} className="p-2 text-slate-500 hover:bg-slate-200 rounded-lg transition-colors" title="恢复原值"><RotateCcw className="w-5 h-5" /></button>
                          <button onClick={cancelEdit} className="p-2 text-slate-500 hover:bg-slate-200 rounded-lg transition-colors"><X className="w-5 h-5" /></button>
                          <button onClick={saveEdit} className="flex items-center gap-1 bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors"><Save className="w-4 h-4" /> 保存并校验</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div><label className="block text-xs font-bold text-slate-500 mb-1">单词 {autoFilledKeys.includes('word') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('word') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><input type="text" value={editForm.word || ''} onChange={e => setEditForm({...editForm, word: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                        <div><label className="block text-xs font-bold text-slate-500 mb-1">音标 {autoFilledKeys.includes('phonetic') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('phonetic') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><input type="text" value={editForm.phonetic || ''} onChange={e => setEditForm({...editForm, phonetic: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">释义 (必填) {autoFilledKeys.includes('meaning') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('meaning') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><input type="text" value={editForm.meaning || ''} onChange={e => setEditForm({...editForm, meaning: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">固定搭配 (每行一个) {autoFilledKeys.includes('collocations') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('collocations') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><textarea value={(editForm.collocations || []).join('\n')} onChange={e => setEditForm({...editForm, collocations: e.target.value.split('\n')})} className="w-full p-2 rounded-lg border border-slate-200 h-20 resize-none" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">例句 {autoFilledKeys.includes('example') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('example') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><textarea value={editForm.example || ''} onChange={e => setEditForm({...editForm, example: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200 h-16 resize-none" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">例句翻译 {autoFilledKeys.includes('exampleTranslation') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('exampleTranslation') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><textarea value={editForm.exampleTranslation || ''} onChange={e => setEditForm({...editForm, exampleTranslation: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200 h-16 resize-none" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">语境短文 {autoFilledKeys.includes('readingContext') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('readingContext') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><textarea value={editForm.readingContext || ''} onChange={e => setEditForm({...editForm, readingContext: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200 h-24 resize-none" /></div>
                        <div className="col-span-2"><label className="block text-xs font-bold text-slate-500 mb-1">语境翻译 {autoFilledKeys.includes('readingContextTranslation') && <span className="text-indigo-500 ml-1">✨系统补齐</span>} {draftKeys.includes('readingContextTranslation') && <span className="text-amber-500 ml-1">✨智能草稿</span>}</label><textarea value={editForm.readingContextTranslation || ''} onChange={e => setEditForm({...editForm, readingContextTranslation: e.target.value})} className="w-full p-2 rounded-lg border border-slate-200 h-16 resize-none" /></div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={i} className={`p-4 rounded-2xl border-l-4 flex flex-col gap-2 ${item.validation.status === 'invalid' ? 'border-rose-500 bg-rose-50/30' : (item.validation.status === 'warning' ? 'border-amber-400 bg-amber-50/30' : 'border-green-500 bg-slate-50')}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-slate-800">{item.word.word || '(无单词)'}</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${item.validation.status === 'invalid' ? 'bg-rose-100 text-rose-700' : (item.validation.status === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700')}`}>
                            {item.validation.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-sm text-slate-600 mt-1 line-clamp-1">{item.word.meaning}</div>
                      </div>
                      <button onClick={() => startEdit(actualIndex)} className="flex items-center gap-1 text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-2 rounded-lg hover:bg-indigo-100 transition-colors">
                        <Edit2 className="w-4 h-4" /> 人工复核
                      </button>
                    </div>

                    {item.validation.errors.length > 0 && (
                      <div className="text-xs text-rose-600 bg-rose-100/50 p-2 rounded-lg mt-1">
                        <strong>修复必须:</strong> {item.validation.errors.join('；')}
                      </div>
                    )}
                    {item.validation.warnings.length > 0 && (
                      <div className="text-xs text-amber-600 bg-amber-100/50 p-2 rounded-lg mt-1">
                        <strong>修复建议:</strong> {item.validation.warnings.join('；')}
                      </div>
                    )}
                  </div>
                );
              })}
              {displayList.length === 0 && (
                <div className="text-center py-10 text-slate-400 font-medium">该分类下没有词条</div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
