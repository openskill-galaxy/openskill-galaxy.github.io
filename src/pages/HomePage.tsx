import { formatStudyTime } from "../utils/studyTime";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadPlatformStats, usePortalData } from "../data/loaders";
import type { PlatformStats } from "../types";
import ModuleCard from "../components/ModuleCard";
import ContinueLearning from "../components/ContinueLearning";
import ErrorNotice from "../components/ErrorNotice";
import {
  IconArrowRight,
  IconLayers,
} from "../components/icons";

function resolveInternalPath(url?: string): { internal: string | null; external: string | null } {
  if (!url) return { internal: null, external: null };
  if (url.startsWith("/")) {
    if (url.startsWith("/module-")) return { internal: null, external: url };
    return { internal: url, external: null };
  }
  const origin = "https://openskill-galaxy.github.io";
  if (url.startsWith(origin)) {
    const rest = url.slice(origin.length) || "/";
    if (rest.startsWith("/module-")) return { internal: null, external: url };
    return { internal: rest.startsWith("/") ? rest : `/${rest}`, external: null };
  }
  return { internal: null, external: url };
}

export default function HomePage() {
  const { data, error } = usePortalData();
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    document.title = "OpenSkill Galaxy | 开放技能星河";
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPlatformStats().then((s) => {
      if (!cancelled && s) setPlatformStats(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <ErrorNotice message={error} />;

  if (!data) {
    return (
      <div className="space-y-16 animate-pulse py-8">
        <div className="space-y-5 max-w-2xl">
          <div className="h-14 bg-surface-2 rounded-2xl w-3/4" />
          <div className="h-6 bg-surface-2 rounded-xl w-5/6" />
          <div className="h-10 bg-surface-2 rounded-xl w-52" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-52 rounded-2xl border border-line bg-surface-2" />
          ))}
        </div>
      </div>
    );
  }

  const featured = ["module-python-basic", "module-database-sql", "module-data-analyst", "module-frontend-dev"]
    .flatMap((slug) => data.modules.find((module) => module.slug === slug) ?? []);
  const launch = [
    { slug: "module-python-basic", symbol: "Py", title: "Python 编程", detail: "从写下第一行代码开始", to: "/modules?activities=1&q=Python" },
    { slug: "module-database-sql", symbol: "SQL", title: "SQL 查询", detail: "对真实数据运行查询", to: "/modules?activities=1&q=SQL" },
    { slug: "module-data-analyst", symbol: "Δ", title: "数据分析项目", detail: "提交一份可复核的分析", to: "/module-data-analyst/?page=%2Fcases", external: true },
  ].filter((item) => data.modules.some((module) => module.slug === item.slug));
  const latestUpdates = [...data.updates]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 4);

  const categoryCounts: Record<string, number> = {};
  for (const m of data.modules) {
    categoryCounts[m.category] = (categoryCounts[m.category] || 0) + 1;
  }

  const stats: { label: string; value: string | number }[] = [
    { label: "技能模块", value: platformStats?.moduleCount ?? data.modules.length },
    { label: "学科分类", value: data.categories.length },
    { label: "学习路线", value: data.paths.length },
    ...(platformStats
      ? [
          { label: "系统课程", value: platformStats.totalCourses },
          { label: "讲义篇数", value: platformStats.totalLessons },
          { label: "练习题", value: platformStats.totalQuestions.toLocaleString() },
        ]
      : []),
  ];

  return (
    <div className="front-page">
      <section className="front-intro">
        <div className="front-copy">
          <p className="front-brand"><IconLayers size={17} /> 开放技能星河</p>
          <h1>从读懂一课<br />到动手做出来</h1>
          <p className="front-lead">学编程、数据和计算机基础。按章节练习，运行自己的代码，从第一道题做到一份完整作品。</p>
          <div className="front-actions">
            <Link className="btn-primary" to="/modules">浏览技能模块 <IconArrowRight size={17} /></Link>
            <Link className="btn-ghost" to="/paths">查看推荐路径</Link>
          </div>
        </div>
        {launch.length > 0 && (
          <div className="front-map" aria-labelledby="launch-heading">
            <div className="front-map-orbits" aria-hidden="true"><i /><i /><i /></div>
            <header className="front-map-header">
              <h2 id="launch-heading">选一项动手做</h2>
              <Link to="/modules?activities=1">所有实作 <IconArrowRight size={15} /></Link>
            </header>
            <div className="front-stations">
              {launch.map((item) => {
                const contents = (
                  <>
                    <span className="front-node" aria-hidden="true">{item.symbol}</span>
                    <span className="min-w-0"><strong>{item.title}</strong><small>{item.detail}</small></span>
                    <IconArrowRight size={16} className="shrink-0" />
                  </>
                );
                return item.external
                  ? <a className="front-station" key={item.slug} href={item.to}>{contents}</a>
                  : <Link className="front-station" key={item.slug} to={item.to}>{contents}</Link>;
              })}
            </div>
          </div>
        )}
      </section>

      <ContinueLearning modules={data.modules} />

      <dl className="front-stats" aria-label="全站内容">
        {stats.map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>

      <section className="front-section">
        <SectionHeader title="按方向探索" action={{ to: "/modules", label: "全部模块" }} />
        <div className="front-category-grid">
          {data.categories.map((cat) => (
            <Link key={cat.id} to={`/modules?category=${cat.id}`} className="front-category">
              <span>{cat.name}</span>
              <small>{categoryCounts[cat.id] || 0} 个模块</small>
              <IconArrowRight size={15} className="shrink-0" />
            </Link>
          ))}
        </div>
      </section>

      <section className="front-section">
        <SectionHeader title="从这些模块开始" action={{ to: "/modules", label: "全部模块" }} />
        <div className="catalog-list">
          {featured.map((item) => <ModuleCard key={item.id} module={item} />)}
        </div>
      </section>

      <section className="front-section">
        <SectionHeader title="学习路径" action={{ to: "/paths", label: "全部路径" }} />
        <div className="front-paths">
          {data.paths.slice(0, 4).map((path) => (
            <Link key={path.id} to={`/paths#${path.slug}`} className="front-path">
              <div className="min-w-0">
                <h3>{path.title}</h3>
                <p>{path.modules.length} 个模块　讲义{formatStudyTime(path.lessonMinutes)}</p>
              </div>
              <IconArrowRight size={18} className="shrink-0 text-brand" />
            </Link>
          ))}
        </div>
      </section>

      {/* Latest updates */}
      <section className="front-section">
        <SectionHeader title="平台动态" />
        <div className="card divide-y divide-line overflow-hidden">
          {latestUpdates.map((u) => {
            const tone =
              u.type === "release"
                ? "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10"
                : u.type === "event"
                ? "text-violet-700 dark:text-violet-300 bg-violet-500/10"
                : "text-sky-700 dark:text-sky-300 bg-sky-500/10";
            const label = u.type === "release" ? "发布" : u.type === "event" ? "活动" : "资讯";
            const { internal, external } = resolveInternalPath(u.url);

            const content = (
              <>
                <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold mt-0.5 ${tone}`}>
                  {label}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-body group-hover:text-brand transition-colors">
                      {u.title}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <time className="text-xs text-subtle tabular-nums">{u.date}</time>
                      {(internal || external) && (
                        <IconArrowRight
                          size={14}
                          className="text-subtle group-hover:text-brand group-hover:translate-x-0.5 transition-all"
                        />
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted leading-relaxed">{u.description}</p>
                </div>
              </>
            );

            if (internal) {
              return (
                <Link
                  key={u.id}
                  to={internal}
                  className="group flex gap-3.5 sm:gap-4 items-start p-5 hover:bg-surface-2/60 transition-colors"
                >
                  {content}
                </Link>
              );
            }
            if (external) {
              return (
                <a
                  key={u.id}
                  href={external}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex gap-3.5 sm:gap-4 items-start p-5 hover:bg-surface-2/60 transition-colors"
                >
                  {content}
                </a>
              );
            }
            return (
              <div key={u.id} className="flex gap-3.5 sm:gap-4 items-start p-5">
                {content}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function SectionHeader({ title, action }: { title: string; action?: { to: string; label: string } }) {
  return (
    <div className="front-section-header">
      <h2>{title}</h2>
      {action && <Link to={action.to}>{action.label} <IconArrowRight size={15} /></Link>}
    </div>
  );
}
