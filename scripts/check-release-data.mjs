// A portal checkout has no module repositories. Check the built catalog before publishing it.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.argv[2] || 'dist/data';
const load = async (name) => JSON.parse(await readFile(join(dir, name + '.json'), 'utf8'));
const fail = (message) => { throw new Error(message); };
const totals = {
  courses: 'totalCourses', lessons: 'totalLessons', knowledgePoints: 'totalKnowledgePoints',
  questions: 'totalQuestions', exams: 'totalExams', cases: 'totalCases', routes: 'totalRoutes',
  tags: 'totalTags', glossary: 'totalGlossary', faqs: 'totalFaqs', searchIndexEntries: 'totalSearchIndexEntries',
};
function indexModules(rows, name) {
  if (!Array.isArray(rows) || !rows.length) fail(name + ' 缺少模块');
  const index = new Map();
  for (const row of rows) {
    if (!row || !/^module-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) || row.slug === 'module-template' ||
        index.has(row.slug)) fail(name + ' 模块标识重复或无效');
    index.set(row.slug, row);
  }
  return index;
}
try {
  const [catalog, stats, health, search] = await Promise.all([
    load('modules'), load('platform-stats'), load('site-health-report'), load('global-search-index'),
  ]);
  const modules = indexModules(catalog, '目录');
  const entries = indexModules(health.modules, '健康报告');
  if (modules.size !== entries.size || modules.size !== stats.moduleCount ||
      modules.size !== health.moduleCount || modules.size !== health.totals?.moduleCount) {
    fail('目录、健康报告和全站统计的模块数不同');
  }
  const counts = new Map();
  const unique = new Set();
  if (!Array.isArray(search)) fail('全站索引需要数组');
  for (const item of search) {
    if (!modules.has(item.moduleSlug) || !['lesson', 'question'].includes(item.type) ||
        typeof item.id !== 'string' || !item.id || typeof item.slug !== 'string' || !item.slug) fail('无效的全站搜索条目');
    const group = item.moduleSlug + '/' + item.type;
    const key = group + '/' + item.id;
    if (unique.has(key)) fail('全站索引出现重复条目 ' + key);
    unique.add(key);
    counts.set(group, (counts.get(group) || 0) + 1);
  }
  const sums = Object.fromEntries(Object.values(totals).map((key) => [key, 0]));
  for (const slug of modules.keys()) {
    const report = entries.get(slug);
    if (!report) fail('健康报告缺少 ' + slug);
    for (const [field, platformKey] of Object.entries(totals)) {
      const n = report.counts?.[field];
      if (!Number.isSafeInteger(n) || n < 0) fail(slug + ' 缺少统计 ' + field);
      sums[platformKey] += n;
    }
    for (const [type, field] of [['lesson', 'lessons'], ['question', 'questions']]) {
      if ((counts.get(slug + '/' + type) || 0) !== report.counts[field]) fail(slug + ' 全站索引与健康报告的 ' + field + ' 数量不一致');
    }
  }
  for (const [key, n] of Object.entries(sums)) {
    if (stats[key] !== n || health.totals?.[key] !== n) fail(key + ' 与逐模块汇总不一致，应为 ' + n);
  }
  console.log('发布数据内部一致：' + modules.size + ' 个模块，' + search.length + ' 条全站课时和题目索引');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
