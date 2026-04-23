import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, BarChart3, CheckCircle2, AlertTriangle, Archive, BookOpen, Download } from 'lucide-react';
import { useStore } from '../store/useStore';
import { format, subDays } from 'date-fns';

import { Word } from '../store/useStore';
import { parseKnowledgeKey, slugify } from '../lib/knowledgePoints';
import { parseCollocation } from '../lib/collocationGenerator';
import { getAllWords, getWordBankId } from '../lib/wordBank';

export default function Report() {
  const navigate = useNavigate();
  const { totalLearned, currentStreak, checkInDates, getArchivedCount, wrongRecords, knowledgeWrongRecords, wrongReasonCounts, todayStudyDate, todayAnswered, todayCorrect, dailyStats } = useStore();
  const [exportOpen, setExportOpen] = useState(false);

  const archivedCount = getArchivedCount();
  const wrongCount = Object.keys(wrongRecords || {}).length;
  const activeWordBankId = getWordBankId();

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const isToday = todayStudyDate === todayStr;
  const todayA = isToday ? (todayAnswered || 0) : 0;
  const todayC = isToday ? (todayCorrect || 0) : 0;
  const todaySeconds = (dailyStats || {})[todayStr]?.seconds || 0;
  const todayAccuracy = todayA === 0 ? null : Math.round((todayC / todayA) * 100);

  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = subDays(new Date(), i);
    const ds = format(d, 'yyyy-MM-dd');
    return { ds, label: format(d, 'MM/dd'), checked: checkInDates.includes(ds) };
  }).reverse();

  const last7DoneDays = last7.filter(d => d.checked).length;
  const last7Stats = last7.map(d => {
    const s = (dailyStats || {})[d.ds];
    return {
      ...d,
      answered: s?.answered || 0,
      correct: s?.correct || 0,
      seconds: s?.seconds || 0,
      newLearned: s?.newLearned || 0,
      totalLearnedSnapshot: s?.totalLearnedSnapshot,
      weakKnowledgeCount: s?.weakKnowledgeCount,
    };
  });

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  // Top 5 Wrong Words
  const allWords = getAllWords() as Word[];
  const wrongList = Object.entries(wrongRecords || {})
    .filter(([_, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, weight]) => {
      const wordObj = allWords.find(w => w.id === id);
      return { id, word: wordObj?.word || id, meaning: wordObj?.meaning || '', weight };
    });

  // Top 5 Confusion Words (based on wrong weight if possible, else just random for demo)
  const confusionWordsList = allWords
    .filter(w => w.confusionWords && w.confusionWords.length > 0)
    .sort((a, b) => (wrongRecords[b.id] || 0) - (wrongRecords[a.id] || 0))
    .slice(0, 5);

  const knowledgeEntries = Object.entries(knowledgeWrongRecords || {})
    .filter(([_, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1]);

  const weakTop5 = knowledgeEntries.slice(0, 5).map(([key, weight]) => ({ key, weight, parsed: parseKnowledgeKey(key) }));
  const weakWordTop5 = knowledgeEntries.filter(([k]) => k.startsWith('word:')).slice(0, 5).map(([key, weight]) => ({ key, weight, parsed: parseKnowledgeKey(key) }));
  const weakCollocationTop5 = knowledgeEntries.filter(([k]) => k.startsWith('collocation:')).slice(0, 5).map(([key, weight]) => ({ key, weight, parsed: parseKnowledgeKey(key) }));
  const weakConfusionTop5 = knowledgeEntries.filter(([k]) => k.startsWith('confusion:')).slice(0, 5).map(([key, weight]) => ({ key, weight, parsed: parseKnowledgeKey(key) }));

  const reasonMap = wrongReasonCounts || {};
  const reasonPairs = Object.entries(reasonMap)
    .filter(([_, c]) => (c || 0) > 0)
    .sort((a, b) => (b[1] || 0) - (a[1] || 0));

  const reasonSuggestion = reasonPairs.slice(0, 3).map(([reason, count]) => {
    if (reason === 'word_unknown') return { reason, count, title: '识词薄弱：建议优先闪卡识词', action: () => navigate('/study') };
    if (reason === 'meaning_confused') return { reason, count, title: '辨义易错：建议优先例句辨义', action: () => navigate('/study?mode=practice') };
    if (reason === 'context_misunderstood') return { reason, count, title: '语境理解薄弱：建议优先语境训练', action: () => navigate('/study?mode=practice') };
    if (reason === 'collocation_unknown') return { reason, count, title: '搭配薄弱：建议优先固定搭配专项', action: () => navigate('/study?mode=collocation') };
    if (reason === 'confusion_mixed') return { reason, count, title: '易混词薄弱：建议优先易混词特训', action: () => navigate('/study?mode=confusion') };
    return { reason, count, title: '粗心：建议放慢速度认真审题', action: () => navigate('/report') };
  });

  const exportDateStr = format(new Date(), 'yyyyMMdd');
  const exportBaseName = `study-report_${activeWordBankId}_${exportDateStr}`;

  const weakForExport = useMemo(() => {
    return weakTop5.map(w => {
      const p = w.parsed;
      if (p && p.type === 'word') {
        const wordObj = allWords.find(x => x.id === p.wordId);
        return {
          key: w.key,
          type: 'word' as const,
          weight: w.weight,
          wordId: p.wordId,
          word: wordObj?.word || undefined,
          meaning: wordObj?.meaning || undefined,
        };
      }
      if (p && p.type === 'collocation') {
        const wordObj = allWords.find(x => x.id === p.wordId);
        const matched = (wordObj?.collocations || [])
          .map(c => parseCollocation(c).en)
          .find(en => slugify(en) === p.collocationSlug);
        return {
          key: w.key,
          type: 'collocation' as const,
          weight: w.weight,
          wordId: p.wordId,
          word: wordObj?.word || undefined,
          collocation: matched || p.collocationSlug,
        };
      }
      if (p && p.type === 'confusion') {
        return {
          key: w.key,
          type: 'confusion' as const,
          weight: w.weight,
          a: p.a,
          b: p.b,
        };
      }
      return { key: w.key, type: 'unknown' as const, weight: w.weight };
    });
  }, [weakTop5, allWords]);

  const suggestionForExport = useMemo(() => {
    return reasonPairs.slice(0, 3).map(([reason, count]) => {
      if (reason === 'word_unknown') return { reason, count, title: '识词薄弱：建议优先闪卡识词', route: '/study' };
      if (reason === 'meaning_confused') return { reason, count, title: '辨义易错：建议优先例句辨义', route: '/study?mode=practice' };
      if (reason === 'context_misunderstood') return { reason, count, title: '语境理解薄弱：建议优先语境训练', route: '/study?mode=practice' };
      if (reason === 'collocation_unknown') return { reason, count, title: '搭配薄弱：建议优先固定搭配专项', route: '/study?mode=collocation' };
      if (reason === 'confusion_mixed') return { reason, count, title: '易混词薄弱：建议优先易混词特训', route: '/study?mode=confusion' };
      return { reason, count, title: '粗心：建议放慢速度认真审题', route: '/report' };
    });
  }, [reasonPairs]);

  const triggerDownload = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportTxt = () => {
    const lines = [
      `========== 学习报告 (${todayStr}) ==========` ,
      `词库：${activeWordBankId}`,
      '',
      '【今日学习概况】',
      `作答题数：${todayA} 题`,
      `正确题数：${todayC} 题`,
      `正 确 率：${todayAccuracy === null ? '—' : `${todayAccuracy}%`}`,
      `学习时长：${todaySeconds > 0 ? formatDuration(todaySeconds) : '—'}`,
      '',
      '【最近 7 天完成概况】',
      `有效打卡天数：${last7DoneDays} 天`,
      '',
      '【当前薄弱知识点 Top 5】',
      ...(weakForExport.length > 0
        ? weakForExport.map((w, i) => {
            if (w.type === 'word') return `${i + 1}. 单词 [${w.word || w.wordId}] (权重: ${w.weight})`;
            if (w.type === 'collocation') return `${i + 1}. 搭配 [${w.word || w.wordId}] - ${w.collocation} (权重: ${w.weight})`;
            if (w.type === 'confusion') return `${i + 1}. 易混词 [${w.a} vs ${w.b}] (权重: ${w.weight})`;
            return `${i + 1}. ${w.key} (权重: ${w.weight})`;
          })
        : ['太棒了，暂无明显薄弱点！']),
      '',
      '【下一步训练建议】',
      ...(suggestionForExport.length > 0
        ? suggestionForExport.map((s, i) => `${i + 1}. ${s.title}`)
        : ['保持目前的学习节奏，每天打卡复习即可。']),
      '',
      '==========================================='
    ];
    triggerDownload(lines.join('\n'), 'text/plain;charset=utf-8', `${exportBaseName}.txt`);
  };

  const handleExportMd = () => {
    const checkedLines = last7.map(d => `- ${d.label}：${d.checked ? '已打卡' : '未打卡'}`);
    const weakLines =
      weakForExport.length > 0
        ? weakForExport.map((w, i) => {
            if (w.type === 'word') return `${i + 1}. **单词**：${w.word || w.wordId}${w.meaning ? `（${w.meaning}）` : ''}（权重：${w.weight}）`;
            if (w.type === 'collocation') return `${i + 1}. **搭配**：${w.word || w.wordId} · ${w.collocation}（权重：${w.weight}）`;
            if (w.type === 'confusion') return `${i + 1}. **易混词**：${w.a} vs ${w.b}（权重：${w.weight}）`;
            return `${i + 1}. ${w.key}（权重：${w.weight}）`;
          })
        : ['- 暂无明显薄弱点'];
    const suggestionLines =
      suggestionForExport.length > 0
        ? suggestionForExport.map((s, i) => `${i + 1}. ${s.title}（入口：${s.route}）`)
        : ['- 保持目前的学习节奏，每天打卡复习即可。'];

    const md = [
      `# 学习报告（${todayStr}）`,
      '',
      `- 词库：**${activeWordBankId}**`,
      '',
      '## 今日概况',
      `- 作答题数：${todayA}`,
      `- 正确题数：${todayC}`,
      `- 正确率：${todayAccuracy === null ? '—' : `${todayAccuracy}%`}`,
      `- 学习时长：${todaySeconds > 0 ? formatDuration(todaySeconds) : '—'}`,
      '',
      '## 最近 7 天打卡',
      ...checkedLines,
      '',
      '## 当前薄弱知识点（Top 5）',
      ...weakLines,
      '',
      '## 下一步训练建议',
      ...suggestionLines,
      '',
    ].join('\n');
    triggerDownload(md, 'text/markdown;charset=utf-8', `${exportBaseName}.md`);
  };

  const handleExportJson = () => {
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      activeWordBankId,
      today: {
        date: todayStr,
        answered: todayA,
        correct: todayC,
        accuracyPercent: todayAccuracy,
        seconds: todaySeconds,
      },
      sevenDaySummary: {
        range: last7.map(d => d.ds),
        doneDays: last7DoneDays,
        days: last7Stats.map(d => ({
          date: d.ds,
          label: d.label,
          checkedIn: d.checked,
          answered: d.answered,
          correct: d.correct,
          seconds: d.seconds,
          newLearned: d.newLearned,
          totalLearnedSnapshot: d.totalLearnedSnapshot ?? null,
          weakKnowledgeCount: d.weakKnowledgeCount ?? null,
        })),
      },
      weakKnowledgePoints: weakForExport,
      trainingSuggestions: suggestionForExport,
    };
    triggerDownload(JSON.stringify(payload, null, 2), 'application/json;charset=utf-8', `${exportBaseName}.json`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="min-h-screen bg-slate-50 flex justify-center"
    >
      <div className="w-full max-w-md bg-slate-50 min-h-screen px-6 py-8 flex flex-col gap-6 shadow-2xl shadow-slate-200/50">
        <header className="flex items-center justify-between mt-4 relative">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <h1 className="text-lg font-bold text-slate-800">学习报告</h1>
          </div>
          <button onClick={() => setExportOpen(v => !v)} className="p-2 -mr-2 rounded-full hover:bg-indigo-50 text-indigo-600 transition-colors" title="导出报告">
            <Download className="w-5 h-5" />
          </button>
          {exportOpen && (
            <div className="absolute right-0 top-12 bg-white border border-slate-100 shadow-lg rounded-2xl p-2 w-44 z-10">
              <button onClick={() => { setExportOpen(false); handleExportTxt(); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 text-sm font-bold text-slate-700">导出 TXT</button>
              <button onClick={() => { setExportOpen(false); handleExportMd(); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 text-sm font-bold text-slate-700">导出 Markdown</button>
              <button onClick={() => { setExportOpen(false); handleExportJson(); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 text-sm font-bold text-slate-700">导出 JSON</button>
            </div>
          )}
        </header>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">今日学习</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-slate-600 mb-1">
                <BookOpen className="w-4 h-4" />
                <span className="text-sm font-bold">已作答</span>
              </div>
              <div className="text-3xl font-black text-slate-800">{todayA}</div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-slate-600 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-bold">正确</span>
              </div>
              <div className="text-3xl font-black text-slate-800">{todayC}</div>
            </div>
          </div>
          <div className="mt-4 text-sm text-slate-500">
            正确率：{todayA === 0 ? '—' : `${Math.round((todayC / todayA) * 100)}%`}
          </div>
        </section>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">学习效果验证</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-2xl p-4">
              <div className="text-sm font-bold text-slate-700 mb-1">今日学习时长</div>
              <div className="text-2xl font-black text-slate-800">{todaySeconds > 0 ? formatDuration(todaySeconds) : '—'}</div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-4">
              <div className="text-sm font-bold text-slate-700 mb-1">近 7 天完成</div>
              <div className="text-2xl font-black text-slate-800">{last7DoneDays} 天</div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="text-xs font-bold text-slate-500">近 7 天掌握变化（新增/累计）</div>
            <div className="space-y-1">
              {last7Stats.map(d => (
                <div key={d.ds} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs">
                  <span className="font-bold text-slate-700">{d.label}</span>
                  <span className="text-slate-600">+{d.newLearned}</span>
                  <span className="text-slate-500">{d.totalLearnedSnapshot === undefined ? '—' : `累计 ${d.totalLearnedSnapshot}`}</span>
                </div>
              ))}
            </div>
            <div className="text-xs font-bold text-slate-500 mt-3">近 7 天薄弱知识点规模（快照）</div>
            <div className="space-y-1">
              {last7Stats.map(d => (
                <div key={d.ds} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs">
                  <span className="font-bold text-slate-700">{d.label}</span>
                  <span className="text-slate-500">{d.weakKnowledgeCount === undefined ? '—' : `${d.weakKnowledgeCount} 个`}</span>
                  <span className="text-slate-500">{d.answered === 0 ? '—' : `${Math.round((d.correct / d.answered) * 100)}%`}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">累计情况</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl p-4 bg-indigo-50">
              <div className="text-sm font-bold text-indigo-700 mb-1">累计掌握</div>
              <div className="text-3xl font-black text-indigo-900">{totalLearned}</div>
            </div>
            <div className="rounded-2xl p-4 bg-orange-50">
              <div className="text-sm font-bold text-orange-700 mb-1">连续打卡</div>
              <div className="text-3xl font-black text-orange-900">{currentStreak}</div>
            </div>
            <div className="rounded-2xl p-4 bg-rose-50">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-700 mb-1">
                <AlertTriangle className="w-4 h-4" />
                错题池
              </div>
              <div className="text-3xl font-black text-rose-900">{wrongCount}</div>
            </div>
            <div className="rounded-2xl p-4 bg-slate-100">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-1">
                <Archive className="w-4 h-4" />
                已归档
              </div>
              <div className="text-3xl font-black text-slate-900">{archivedCount}</div>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">最近高频错词 Top 5</div>
            {wrongCount > 0 && (
              <button 
                onClick={() => navigate('/study?mode=wrong')}
                className="text-xs font-bold text-rose-500 bg-rose-50 px-2 py-1 rounded-lg hover:bg-rose-100 transition-colors"
              >
                去特训
              </button>
            )}
          </div>
          
          {wrongList.length > 0 ? (
            <div className="space-y-2">
              {wrongList.map((item, i) => (
                <div key={item.id} className="flex items-center justify-between bg-rose-50/50 rounded-2xl px-4 py-3 border border-rose-100/50">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800">{item.word}</div>
                      <div className="text-xs text-slate-500 line-clamp-1">{item.meaning}</div>
                    </div>
                  </div>
                  <div className="text-xs font-bold text-rose-400 bg-white px-2 py-1 rounded-lg shadow-sm">
                    错 {item.weight} 次
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-sm text-slate-400 bg-slate-50 rounded-2xl">
              太棒了！当前没有错题记录
            </div>
          )}
        </section>

        <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">最近 7 天打卡</div>
          <div className="space-y-2">
            {last7.map(d => (
              <div key={d.ds} className="flex items-center justify-between bg-slate-50 rounded-2xl px-4 py-3">
                <div className="text-sm font-bold text-slate-700">{d.label}</div>
                <div className={`text-xs font-bold px-2 py-1 rounded-full ${d.checked ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {d.checked ? '已打卡' : '未打卡'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {confusionWordsList.length > 0 && (
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">高频易混词 Top 5</div>
              <button 
                onClick={() => navigate('/study?mode=confusion')}
                className="text-xs font-bold text-amber-500 bg-amber-50 px-2 py-1 rounded-lg hover:bg-amber-100 transition-colors"
              >
                去特训
              </button>
            </div>
            
            <div className="space-y-2">
              {confusionWordsList.map((item, i) => (
                <div key={item.id} className="flex flex-col gap-1 bg-amber-50/30 rounded-2xl px-4 py-3 border border-amber-100/50">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">{item.word}</span>
                    <span className="text-xs text-slate-500">vs</span>
                    <span className="font-bold text-amber-600">{item.confusionWords?.join(', ')}</span>
                  </div>
                  <div className="text-xs text-slate-500 line-clamp-1">{item.meaning}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {weakTop5.length > 0 && (
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">薄弱知识点 Top 5（建议优先复习）</div>
              <button
                onClick={() => navigate('/study?mode=knowledge')}
                className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
              >
                开始复训
              </button>
            </div>
            <div className="space-y-2">
              {weakTop5.map(item => {
                const p = item.parsed;
                if (!p) return null;
                if (p.type === 'word') {
                  const w = allWords.find(x => x.id === p.wordId);
                  return (
                    <div key={item.key} className="flex items-center justify-between bg-rose-50/40 rounded-2xl px-4 py-3 border border-rose-100/50">
                      <div>
                        <div className="font-bold text-slate-800">{w?.word || p.wordId}</div>
                        <div className="text-xs text-slate-500 line-clamp-1">{w?.meaning || ''}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/study?mode=knowledge&kp=${encodeURIComponent(item.key)}`)}
                          className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                          去复训
                        </button>
                        <div className="text-xs font-bold text-rose-400 bg-white px-2 py-1 rounded-lg shadow-sm">权重 {item.weight}</div>
                      </div>
                    </div>
                  );
                }
                if (p.type === 'collocation') {
                  const w = allWords.find(x => x.id === p.wordId);
                  const matched = (w?.collocations || [])
                    .map(c => parseCollocation(c).en)
                    .find(en => slugify(en) === p.collocationSlug);
                  return (
                    <div key={item.key} className="flex items-center justify-between bg-teal-50/40 rounded-2xl px-4 py-3 border border-teal-100/50">
                      <div>
                        <div className="font-bold text-slate-800">{w?.word || p.wordId}</div>
                        <div className="text-xs text-slate-500">搭配薄弱点：{matched || p.collocationSlug}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/study?mode=knowledge&kp=${encodeURIComponent(item.key)}`)}
                          className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                          去复训
                        </button>
                        <div className="text-xs font-bold text-teal-500 bg-white px-2 py-1 rounded-lg shadow-sm">权重 {item.weight}</div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={item.key} className="flex items-center justify-between bg-amber-50/40 rounded-2xl px-4 py-3 border border-amber-100/50">
                    <div>
                      <div className="font-bold text-slate-800">{p.a} vs {p.b}</div>
                      <div className="text-xs text-slate-500">易混对比薄弱点</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/study?mode=knowledge&kp=${encodeURIComponent(item.key)}`)}
                        className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
                      >
                        去复训
                      </button>
                      <div className="text-xs font-bold text-amber-600 bg-white px-2 py-1 rounded-lg shadow-sm">权重 {item.weight}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4">
              <button onClick={() => navigate('/study?mode=wrong')} className="py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors">复习单词</button>
              <button onClick={() => navigate('/study?mode=collocation')} className="py-2 rounded-xl text-xs font-bold bg-teal-50 text-teal-600 hover:bg-teal-100 transition-colors">练搭配</button>
              <button onClick={() => navigate('/study?mode=confusion')} className="py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors">练易混</button>
            </div>
          </section>
        )}

        {(weakWordTop5.length > 0 || weakCollocationTop5.length > 0 || weakConfusionTop5.length > 0) && (
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">薄弱点分类</div>
            <div className="space-y-3">
              {weakWordTop5.length > 0 && <div className="text-xs font-bold text-slate-500">高频错单词：{weakWordTop5.length} 条</div>}
              {weakCollocationTop5.length > 0 && <div className="text-xs font-bold text-slate-500">高频错搭配：{weakCollocationTop5.length} 条</div>}
              {weakConfusionTop5.length > 0 && <div className="text-xs font-bold text-slate-500">高频易混点：{weakConfusionTop5.length} 条</div>}
            </div>
          </section>
        )}

        {reasonSuggestion.length > 0 && (
          <section className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">下一步行动指引（基于近期错因）</div>
            <div className="space-y-2">
              {reasonSuggestion.map(s => (
                <div key={s.reason} className="flex items-center justify-between bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100">
                  <div>
                    <div className="font-bold text-slate-800">{s.title}</div>
                    <div className="text-xs text-slate-500">出现 {s.count} 次</div>
                  </div>
                  <button
                    onClick={s.action}
                    className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-colors"
                  >
                    去训练
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </motion.div>
  );
}
