import type {
  Module,
  LearningPath,
  CareerPath,
  CapabilityDimension,
  Category,
  SearchResult,
} from "../types";

export interface SearchInput {
  modules: Module[];
  paths: LearningPath[];
  categories: Category[];
  careers: CareerPath[];
  capabilities: CapabilityDimension[];
}

export function buildSearchIndex(input: SearchInput): SearchResult[] {
  const moduleResults: SearchResult[] = input.modules.map((m) => ({
    type: "module",
    id: m.id,
    title: m.title,
    summary: m.summary,
    url: `/modules/${m.slug}`,
    tags: m.tags,
    topics: m.topics,
  }));

  const pathResults: SearchResult[] = input.paths.map((p) => ({
    type: "path",
    id: p.id,
    title: p.title,
    summary: p.summary,
    url: `/paths#${p.slug}`,
    tags: p.tags,
  }));

  const categoryResults: SearchResult[] = input.categories.map((c) => ({
    type: "category",
    id: c.id,
    title: c.name,
    summary: c.description,
    url: `/modules?category=${c.id}`,
  }));

  const careers: SearchResult[] = input.careers.map((career) => ({
    type: "career", id: career.id, title: career.title, summary: career.summary,
    url: `/paths?tab=careers#${career.id}`,
  }));
  const capabilities: SearchResult[] = input.capabilities.map((capability) => ({
    type: "capability", id: capability.id, title: capability.name, summary: capability.description,
    url: `/paths?tab=capabilities#${capability.id}`,
  }));
  return [...moduleResults, ...pathResults, ...categoryResults, ...careers, ...capabilities];
}

const TYPE_BONUS: Record<SearchResult["type"], number> = {
  module: 4,
  path: 3,
  category: 3,
  career: 3,
  capability: 3,
  lesson: 1,
  question: 0,
};

const TYPE_PRIORITY: Record<SearchResult["type"], number> = {
  module: 5,
  path: 4,
  category: 3,
  career: 3,
  capability: 3,
  lesson: 2,
  question: 1,
};

export function search(
  index: SearchResult[],
  query: string,
  limit = 20
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = index.map((item) => {
    const titleLower = item.title.toLowerCase();
    const tagsLower = item.tags ? item.tags.map((tag) => tag.toLowerCase()) : [];
    const topicsLower = item.topics ? item.topics.map((topic) => topic.toLowerCase()) : [];
    const moduleTitleLower = item.moduleTitle ? item.moduleTitle.toLowerCase() : "";
    const activityTitleLower = item.activityTitle ? item.activityTitle.toLowerCase() : "";
    const summaryLower = (item.summary || "").toLowerCase();

    let baseScore = 0;
    let matchedTokens = 0;

    // An exact title query should always beat incidental matches in summaries,
    // tags, or the module label.
    if (titleLower === q || activityTitleLower === q) baseScore += 20;

    for (const t of tokens) {
      let tokenMatched = false;
      if (titleLower.includes(t)) {
        baseScore += titleLower === t ? 8 : 6;
        tokenMatched = true;
      }
      if (tagsLower.length > 0 && tagsLower.some((tag) => tag.includes(t))) {
        baseScore += tagsLower.some((tag) => tag === t) ? 7 : 5;
        tokenMatched = true;
      }
      if (topicsLower.length > 0 && topicsLower.some((topic) => topic.includes(t))) {
        baseScore += topicsLower.some((topic) => topic === t) ? 4 : 3;
        tokenMatched = true;
      }
      if (moduleTitleLower && moduleTitleLower.includes(t)) {
        baseScore += 2;
        tokenMatched = true;
      }
      if (activityTitleLower && activityTitleLower.includes(t)) {
        baseScore += activityTitleLower === t ? 8 : 6;
        tokenMatched = true;
      }
      if (summaryLower.includes(t)) {
        baseScore += 1;
        tokenMatched = true;
      }
      if (tokenMatched) matchedTokens++;
    }

    if (baseScore === 0) return { item, score: 0 };

    const allTokensBonus = tokens.length > 1 && matchedTokens === tokens.length ? 6 : 0;
    const score = baseScore + matchedTokens * 2 + allTokensBonus + (TYPE_BONUS[item.type] ?? 0);
    return { item, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (TYPE_PRIORITY[b.item.type] ?? 0) - (TYPE_PRIORITY[a.item.type] ?? 0);
    })
    .slice(0, limit)
    .map((s) => s.item);
}
