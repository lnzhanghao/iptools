# 开发文档（Developer Guide）

本项目是一个纯前端的英语词汇学习 + 打卡 + 复习应用，使用本地持久化（Zustand persist + localStorage）保存学习进度，无需后端。

## 1. 快速开始

### 1.1 安装与启动

```bash
npm install
npm run dev -- --host 0.0.0.0 --port 5174
```

默认访问：
- http://localhost:5174/

构建与类型检查：

```bash
npm run check
npm run build
```

### 1.2 重置学习进度

本项目使用 localStorage 存储状态，key 为：
- `vocabulary-app-state-v3`

如需重置进度：
- 打开浏览器开发者工具 → Application/Storage → Local Storage → 删除该 key

## 2. 目录结构

```text
src/
  data/words.json          词库
  store/useStore.ts        全局状态：复习算法、打卡、抽题
  pages/Home.tsx           首页：打卡入口 + 专项做题入口
  pages/Study.tsx          学习页：题型引擎（Level 1/2/3）+ 错题回炉 + 归档
  pages/Success.tsx        打卡成功页：庆祝 + 继续做题入口
  App.tsx                  路由
```

## 3. 路由与模式

路由定义（见 src/App.tsx）：
- `/`：首页
- `/study`：学习/复习页
- `/success`：打卡成功页

### 3.1 学习模式（默认）

进入 `/study`：
- 先抽取“今日到期复习词”（`getTodayReviewWords`）
- 再抽取“新词”（`getNewWords`，默认一次 10 个，随机）
- 拼成 session 队列：`[复习词...] + [新词...]`

### 3.2 专项做题模式（不打卡也可做题）

进入 `/study?mode=practice`：
- 从已经学习过的词里抽取练习题（`getPracticeWords`）
- 强制题型为 Level 2 或 Level 3（随机指定 forcedLevel）
- 做错会被压回队尾，同时强制降级到 Level 1 复习（forcedLevel = 1）

入口位置：
- 首页按钮：“专项做题训练”（Home.tsx）
- 打卡成功页按钮：“继续做题巩固”（Success.tsx）

## 4. 状态管理与复习算法

状态集中在 src/store/useStore.ts。

### 4.1 关键状态

- `progressRecord: Record<string, WordProgress>`
  - `level`: 1/2/3（题型等级）
  - `nextReviewDate`: 下次复习日期
  - `interval, repetition, easeFactor`: SM-2 相关参数
  - `isArchived`: 手动归档（不再复习）

### 4.2 SM-2 简化逻辑（实现位置：useStore.ts）

- 答对：
  - repetition + 1
  - interval：第 1 次 1 天、第 2 次 6 天、之后 interval * easeFactor
  - level + 1（最多到 3）
  - nextReviewDate = today + interval
- 答错：
  - repetition = 0
  - interval = 1
  - easeFactor = max(1.3, easeFactor - 0.2)
  - level - 1（最低到 1）
  - nextReviewDate = today（当日回炉）

## 5. 题型引擎（Study.tsx）

Study.tsx 内部按 level 渲染不同组件：

### 5.1 Level 1：闪卡（FlashcardMode）

- 先看释义（“查看释义”），再选择“认识/不认识”
- 支持“手动归档”（右上角 Archive）

### 5.2 Level 2：单项选择（MultipleChoiceMode）

- 从例句中把目标词挖空为 `_________`
- 提供 A/B/C/D 四个选项（1 个正确 + 3 个随机干扰）

### 5.3 Level 3：语境选择（ReadingMode）

- 从短文语境中挖空
- 提供 A/B/C/D 四个选项（同 Level 2）

### 5.4 错题回炉机制（关键）

父组件 `handleNext(isCorrect)`：
- `recordWordResult(wordId, isCorrect)` 更新 SM-2
- 如果答错：把当前题追加到队尾（并在专项模式下 forcedLevel=1）
- 然后 index + 1 进入下一题

专项模式下“做错 → 队尾 → 强制回闪卡”，用于确保“练会为止”。

## 6. 词库数据与“考点标红”

词库文件：`src/data/words.json`。

闪卡释义页会将：
- 固定搭配模块标题与英文搭配部分标红
- 中文解释保持灰色
- 多词性释义自动分行（如 `n.` / `v.` / `adj.` 等）

具体字段格式见 DATA_SCHEMA.md。

## 7. 常见问题排查

### 7.1 “答错一道题出现多个解析”

通常是组件内部 `showResult` 之类的状态没有重置导致的。
本项目已经在 ReadingMode/MultipleChoiceMode 的“继续”按钮中先 reset 再通知父组件跳题。

### 7.2 “今天已打卡无法继续学习”

首页按钮现在允许“已打卡，继续新词”，同时提供“专项做题训练”入口。

### 7.3 “词库越做越少/学完了”

当词库本身条目不足，或全部条目 nextReviewDate 被推迟到未来日期时，会出现“没有复习任务/没有新词”的提示。
解决方式：补充 words.json 词条，或在专项模式下练习已学词。

