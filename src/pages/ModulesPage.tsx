import ShortLessons, { timeLimits } from "../components/ShortLessons";
import RunnableActivities from "../components/RunnableActivities";
import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { usePortalData } from "../data/loaders";
import CategoryTabs from "../components/CategoryTabs";
import ModuleCard from "../components/ModuleCard";
import ErrorNotice from "../components/ErrorNotice";
import { IconArrowRight, IconSearch } from "../components/icons";
import type { SkillLevel } from "../types";

const levelOrder: Record<SkillLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const levelOptions: { id: "all" | SkillLevel; label: string }[] = [
  { id: "all", label: "全部难度" },
  { id: "beginner", label: "入门" },
  { id: "intermediate", label: "进阶" },
  { id: "advanced", label: "高阶" },
];

export default function ModulesPage() {
  const { data, error } = usePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get("category") || "all";
  const levelParam = searchParams.get("level") || "all";
  const activeLevel: "all" | SkillLevel =
    levelParam === "beginner" || levelParam === "intermediate" || levelParam === "advanced"
      ? levelParam
      : "all";
  const keyword = searchParams.get("q") || "";
  const requestedLimit = Number(searchParams.get("minutes"));
  const timeLimit = timeLimits.includes(requestedLimit) ? requestedLimit : null;
  const showActivities = searchParams.get("activities") === "1";

  useEffect(() => {
    document.title = "技能模块 | OpenSkill Galaxy";
  }, []);

  function updateParams(mutator: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams);
    mutator(next);
    setSearchParams(next, { replace: true });
  }

  function handleSelectCategory(id: string) {
    updateParams((p) => {
      if (id === "all") p.delete("category");
      else p.set("category", id);
    });
  }

  function handleSelectLevel(lvl: "all" | SkillLevel) {
    updateParams((p) => {
      if (lvl === "all") p.delete("level");
      else p.set("level", lvl);
    });
  }

  function handleKeywordChange(val: string) {
    updateParams((p) => {
      if (val) p.set("q", val);
      else p.delete("q");
    });
  }

  function handleClearFilters() {
    setSearchParams(showActivities ? { activities: "1" } : {}, { replace: true });
  }

  const counts = useMemo(() => {
    if (!data) return {};
    const c: Record<string, number> = { all: data.modules.length };
    for (const m of data.modules) {
      c[m.category] = (c[m.category] || 0) + 1;
    }
    return c;
  }, [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const kw = keyword.trim().toLowerCase();
    return data.modules
      .filter((m) => (active === "all" ? true : m.category === active))
      .filter((m) => (activeLevel === "all" ? true : m.level === activeLevel))
      .filter((m) =>
        kw
          ? `${m.title} ${m.summary} ${m.tags.join(" ")} ${m.topics.join(" ")}`.toLowerCase().includes(kw)
          : true
      )
      .sort((a, b) => levelOrder[a.level] - levelOrder[b.level] || a.title.localeCompare(b.title));
  }, [data, active, activeLevel, keyword]);

  if (error) return <ErrorNotice message={error} />;
  if (!data) {
    return (
      <div className="space-y-8 animate-pulse py-8">
        <header className="space-y-4">
          <div className="h-9 bg-surface-2 rounded-xl w-48" />
          <div className="h-4 bg-surface-2 rounded-lg w-72" />
        </header>
        <div className="flex flex-wrap gap-2 pb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-8 bg-surface-2 rounded-lg w-20" />
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 rounded-2xl border border-line bg-surface-2" />
          ))}
        </div>
      </div>
    );
  }

  const hasActiveFilter = active !== "all" || activeLevel !== "all" || keyword.trim().length > 0;

  return (
    <div className="space-y-6">
      <header className="index-heading space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-body">技能模块图谱</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <p>
            共收录 {data.modules.length} 个独立技能模块，分布于 {data.categories.length} 个专业学科分类。
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
            或按
            <Link to="/paths" className="text-brand font-medium hover:underline">
              学习路径
            </Link>
            /
            <Link to="/paths?tab=careers" className="inline-flex items-center gap-0.5 text-brand font-medium hover:underline">
              职业方向 <IconArrowRight size={12} />
            </Link>
            探索
          </span>
        </div>
      </header>

      {/* Toolbar: search + level filter + match count */}
      <div className="catalog-toolbar flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-64 md:w-72 relative flex items-center">
            <input
              type="search"
              value={keyword}
              onChange={(e) => handleKeywordChange(e.target.value)}
              placeholder="过滤模块、标签…"
              aria-label="过滤模块、标签"
              className="input pl-9 py-2 text-base sm:text-sm"
            />
            <span className="absolute left-3 text-subtle pointer-events-none">
              <IconSearch size={15} />
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1" role="group" aria-label="按难度筛选">
            {levelOptions.map((opt) => {
              const isSelected = activeLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectLevel(opt.id)}
                  aria-pressed={isSelected}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-accent text-white shadow-sm"
                      : "text-muted hover:text-body hover:bg-surface-2"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-subtle font-medium tabular-nums shrink-0">
          <span role="status">
            显示 {filtered.length} / {data.modules.length} 个模块
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-brand hover:underline font-medium"
            >
              重置筛选
            </button>
          )}
        </div>
      </div>

      {/* Category tabs */}
      <CategoryTabs
        categories={data.categories}
        active={active}
        counts={counts}
        onSelect={handleSelectCategory}
      />

      <div className="catalog-finders">
        <RunnableActivities modules={filtered} open={showActivities} onOpenChange={(open) => {
          updateParams((params) => {
            if (open) params.set("activities", "1");
            else params.delete("activities");
          });
        }} />

        <ShortLessons modules={filtered} limit={timeLimit} onLimitChange={(minutes) => {
          updateParams((params) => {
            if (minutes) params.set("minutes", String(minutes));
            else params.delete("minutes");
          });
        }} />
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center space-y-4">
          <p className="text-sm text-muted">没有找到匹配的技能模块。</p>
          {hasActiveFilter && (
            <button type="button" onClick={handleClearFilters} className="btn-ghost text-sm">
              清除筛选条件
            </button>
          )}
        </div>
      ) : (
        <div className="catalog-list">
          {filtered.map((m) => (
            <ModuleCard key={m.id} module={m} />
          ))}
        </div>
      )}
    </div>
  );
}
