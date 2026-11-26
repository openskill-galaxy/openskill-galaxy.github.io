import { formatStudyTime } from "../utils/studyTime";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  buildModuleResolver,
  loadCapabilityMap,
  loadCareerPaths,
  resolveModules,
  usePortalData,
} from "../data/loaders";
import type { CapabilityDimension, CareerPath, Module } from "../types";
import { navigateTabList } from "../utils/tabNavigation";
import ErrorNotice from "../components/ErrorNotice";

type PathsTab = "paths" | "careers" | "capabilities";

const levelLabel = { beginner: "入门", intermediate: "进阶", advanced: "高阶" };
const levelColor = {
  beginner: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold",
  intermediate: "bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold",
  advanced: "bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold",
};

function normalizeTab(raw: string | null): PathsTab {
  if (raw === "careers" || raw === "capabilities") return raw;
  return "paths";
}

export default function LearningPathsPage() {
  const { data, error } = usePortalData();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = normalizeTab(searchParams.get("tab"));
  const { hash } = useLocation();

  const [loadAttempt, setLoadAttempt] = useState(0);
  const [careers, setCareers] = useState<CareerPath[] | null>(null);
  const [capabilities, setCapabilities] = useState<CapabilityDimension[] | null>(null);

  useEffect(() => {
    document.title = "学习路径 | OpenSkill Galaxy";
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadCareerPaths(), loadCapabilityMap()]).then(([cr, cap]) => {
      if (!cancelled) {
        setCareers(cr);
        setCapabilities(cap);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  // 数据与当前 Tab 内容就绪后滚动到 #<slug> 锚点
  useEffect(() => {
    if (!data || !hash) return;
    if (activeTab === "careers" && !careers) return;
    if (activeTab === "capabilities" && !capabilities) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: "start" });
  }, [data, careers, capabilities, hash, activeTab]);

  function handleSelectTab(tab: PathsTab) {
    const next = new URLSearchParams(searchParams);
    if (tab === "paths") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next, { replace: true });
  }

  function retryDetails() {
    setCareers(null);
    setCapabilities(null);
    setLoadAttempt((value) => value + 1);
  }

  if (error) return <ErrorNotice message={error} />;
  if (!data) {
    return (
      <div className="space-y-8 animate-pulse py-4">
        <header className="space-y-3">
          <div className="h-9 bg-surface-2 rounded-xl w-64" />
          <div className="h-4 bg-surface-2 rounded-lg w-96 max-w-full" />
        </header>
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-56 rounded-2xl border border-line bg-surface-2" />
        ))}
      </div>
    );
  }

  const modByRef = buildModuleResolver(data.modules);

  const tabs: { id: PathsTab; label: string; count?: number }[] = [
    { id: "paths", label: "学习路径", count: data.paths.length },
    { id: "careers", label: "职业方向", count: careers?.length },
    { id: "capabilities", label: "能力图谱", count: capabilities?.length },
  ];

  return (
    <div className="space-y-8">
      <header className="index-heading space-y-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-body">系统化学习路径</h1>
          <p className="text-sm text-muted">
            按学习目标、职业方向或能力选择模块，查看建议顺序与实践项目。
          </p>
        </div>

        {/* Segmented Tabs */}
        <div
          role="tablist"
          onKeyDown={navigateTabList}
          aria-label="路径与方向视图切换"
          className="grid grid-cols-3 sm:inline-flex rounded-xl border border-line bg-surface p-1 gap-1"
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`paths-tab-${t.id}`}
                aria-controls="paths-panel"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                onClick={() => handleSelectTab(t.id)}
                className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-1 sm:px-3.5 py-2 text-xs sm:text-sm font-medium transition-all ${
                  isActive
                    ? "bg-accent text-white shadow-sm"
                    : "text-muted hover:text-body hover:bg-surface-2"
                }`}
              >
                {t.label}
                {typeof t.count === "number" && (
                  <span
                    className={`rounded px-1.5 text-[11px] tabular-nums ${
                      isActive ? "bg-white/20 text-white" : "bg-surface-2 text-subtle"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <div id="paths-panel" role="tabpanel" aria-labelledby={`paths-tab-${activeTab}`}>
      {/* Tab 1: Learning Paths */}
      {activeTab === "paths" && (
        <div className="space-y-6">
          {/* Quick jump index */}
          <nav aria-label="学习路径快速导航" className="flex flex-wrap gap-2">
            {data.paths.map((p) => (
              <a
                key={p.id}
                href={`#${p.slug}`}
                className="tag hover:border-line-strong hover:text-body transition"
              >
                {p.title}
              </a>
            ))}
          </nav>

          <div className="space-y-6">
            {data.paths.map((p) => {
              const allModules = resolveModules(p.modules, modByRef);
              const hasStages = Boolean(p.stages && p.stages.length > 0);
              let stepOffset = 0;

              return (
                <section key={p.id} id={p.slug} className="path-route card p-4 sm:p-6 md:p-8 space-y-6 scroll-mt-24">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-line pb-5">
                    <div className="space-y-2">
                      <h2 className="text-xl font-semibold text-body tracking-tight">{p.title}</h2>
                      <p className="text-sm text-muted max-w-2xl leading-relaxed">{p.summary}</p>
                      {p.targetAudience && (
                        <p className="text-xs text-subtle">
                          适用人群：<span className="text-muted font-medium">{p.targetAudience}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:max-w-[45%]">
                      <span className={`rounded-md px-2 py-0.5 text-xs ${levelColor[p.level]}`}>
                        {levelLabel[p.level]}
                      </span>
                      <span className="tag">{allModules.length} 个模块</span>
                      {p.estimatedMonths ? (
                        <span className="tag">建议周期 {p.estimatedMonths} 个月</span>
                      ) : null}
                      <span className="tag">讲义{formatStudyTime(p.lessonMinutes)}</span>
                    </div>
                  </div>

                  {/* Stages or flat timeline */}
                  {hasStages ? (
                    <div className="space-y-6">
                      {p.stages!.map((stage, stageIdx) => {
                        const stageModules = resolveModules(stage.modules, modByRef);
                        if (stageModules.length === 0) return null;
                        const currentStart = stepOffset;
                        stepOffset += stageModules.length;
                        return (
                          <div key={`${p.id}-stage-${stageIdx}`} className="space-y-3">
                            <div className="flex items-center gap-2.5">
                              <span className="tag tag-accent">
                                阶段 {stageIdx + 1} · {stage.name}
                              </span>
                              {stage.months ? (
                                <span className="text-xs text-subtle font-medium">
                                  建议 {stage.months} 个月
                                </span>
                              ) : null}
                            </div>
                            <div className="relative pl-7 border-l border-line ml-3.5 space-y-4">
                              {stageModules.map((m, idx) => (
                                <div key={m.id} className="relative">
                                  <span className="absolute -left-[42px] top-0 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-brand text-xs font-bold ring-4 ring-surface">
                                    {currentStart + idx + 1}
                                  </span>
                                  <Link
                                    to={`/modules/${m.slug}`}
                                    className="text-sm font-semibold text-body hover:text-brand transition"
                                  >
                                    {m.title}
                                  </Link>
                                  <p className="text-xs text-muted leading-relaxed max-w-2xl line-clamp-1 mt-0.5">
                                    讲义{formatStudyTime(m.lessonMinutes)} · {m.summary}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="relative pl-7 border-l border-line ml-3.5 space-y-5">
                      {allModules.map((m, i) => (
                        <div key={m.id} className="relative">
                          <span className="absolute -left-[42px] top-0 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-brand text-xs font-bold ring-4 ring-surface">
                            {i + 1}
                          </span>
                          <Link
                            to={`/modules/${m.slug}`}
                            className="text-sm font-semibold text-body hover:text-brand transition"
                          >
                            {m.title}
                          </Link>
                          <p className="text-xs text-muted leading-relaxed max-w-2xl line-clamp-1 mt-0.5">
                            讲义{formatStudyTime(m.lessonMinutes)} · {m.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {(p.outcomes?.length || p.capstoneProjects?.length || p.tags.length > 0) && (
                    <div className="border-t border-line pt-4 space-y-3">
                      {p.outcomes && p.outcomes.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="text-subtle font-medium">核心成果：</span>
                          {p.outcomes.map((o) => (
                            <span key={o} className="tag">
                              {o}
                            </span>
                          ))}
                        </div>
                      )}
                      {p.capstoneProjects && p.capstoneProjects.length > 0 && (
                        <div className="text-xs text-muted">
                          <span className="text-subtle font-medium">实战项目建议：</span>
                          {p.capstoneProjects.join(" · ")}
                        </div>
                      )}
                      {p.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {p.tags.map((t) => (
                            <span key={t} className="tag">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Career Paths */}
      {activeTab === "careers" && (
        <div className="space-y-6">
          {!careers ? (
            <div className="grid gap-5 md:grid-cols-2 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl border border-line bg-surface-2" />
              ))}
            </div>
          ) : !careers.length ? (
            <div className="card p-6 space-y-3" role="status">
              <p className="text-sm text-muted">职业方向数据暂不可用。</p>
              <button type="button" className="btn-ghost" onClick={retryDetails}>重新加载</button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {careers.map((cr) => (
                <section
                  key={cr.id}
                  id={cr.id}
                  className="card p-6 space-y-5 scroll-mt-24 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold text-body">{cr.title}</h2>
                      <p className="text-sm text-muted mt-1">{cr.summary}</p>
                    </div>

                    <div className="space-y-3 text-xs">
                      <ModuleChipGroup
                        title="核心必修"
                        modules={resolveModules(cr.requiredModules, modByRef)}
                      />
                      <ModuleChipGroup
                        title="推荐进阶"
                        modules={resolveModules(cr.recommendedModules, modByRef)}
                      />
                      <ModuleChipGroup
                        title="实战项目"
                        modules={resolveModules(cr.projectModules, modByRef)}
                      />
                      <ModuleChipGroup
                        title="求职面试"
                        modules={resolveModules(cr.interviewModules, modByRef)}
                      />
                    </div>
                  </div>

                  {cr.portfolioAdvice && (
                    <div className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-xs text-muted leading-relaxed">
                      <span className="font-semibold text-body">作品集建议：</span>
                      {cr.portfolioAdvice}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Capability Map */}
      {activeTab === "capabilities" && (
        <div className="space-y-6">
          {!capabilities ? (
            <div className="grid gap-5 md:grid-cols-2 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl border border-line bg-surface-2" />
              ))}
            </div>
          ) : !capabilities.length ? (
            <div className="card p-6 space-y-3" role="status">
              <p className="text-sm text-muted">能力图谱数据暂不可用。</p>
              <button type="button" className="btn-ghost" onClick={retryDetails}>重新加载</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {capabilities.map((cap) => {
                const beg = resolveModules(cap.beginnerModules, modByRef);
                const int = resolveModules(cap.intermediateModules, modByRef);
                const adv = resolveModules(cap.advancedModules, modByRef);
                return (
                  <section key={cap.id} id={cap.id} className="card min-w-0 break-words p-4 sm:p-6 space-y-4 scroll-mt-24">
                    <div>
                      <h2 className="text-lg font-semibold text-body">{cap.name}</h2>
                      <p className="text-sm text-muted mt-1">{cap.description}</p>
                    </div>

                    <div className="space-y-3 text-xs">
                      <ModuleChipGroup title="初级" modules={beg} />
                      <ModuleChipGroup title="中级" modules={int} />
                      <ModuleChipGroup title="高级" modules={adv} />
                    </div>

                    {(cap.relatedCareers.length > 0 || cap.projectSuggestions.length > 0) && (
                      <div className="border-t border-line pt-3 space-y-2 text-xs text-muted">
                        {cap.relatedCareers.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-subtle font-medium">对应岗位：</span>
                            {cap.relatedCareers.map((rc) => (
                              <span key={rc} className="tag">
                                {rc}
                              </span>
                            ))}
                          </div>
                        )}
                        {cap.projectSuggestions.length > 0 && (
                          <div>
                            <span className="text-subtle font-medium">实践建议：</span>
                            {cap.projectSuggestions.join(" · ")}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

function ModuleChipGroup({ title, modules }: { title: string; modules: Module[] }) {
  if (modules.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-semibold text-subtle uppercase tracking-wider">{title}</div>
      <div className="flex flex-wrap gap-1.5">
        {modules.map((m) => (
          <Link
            key={m.id}
            to={`/modules/${m.slug}`}
            className="inline-flex items-center rounded-md border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-body hover:border-line-strong hover:text-brand transition"
          >
            {m.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
