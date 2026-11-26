import { formatStudyTime } from "../utils/studyTime";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  buildModuleResolver,
  loadCareerPaths,
  loadModuleDependencies,
  resolveModules,
  usePortalData,
} from "../data/loaders";
import type { CareerPath, ModuleDependency } from "../types";
import {
  colorFromId,
  monogram,
  IconArrowRight,
  IconGithub,
  IconExternal,
  IconLayers,
  IconRoute,
} from "../components/icons";
import ErrorNotice from "../components/ErrorNotice";

const levelLabel = { beginner: "入门", intermediate: "进阶", advanced: "高阶" } as const;
const levelColor = {
  beginner: "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10",
  intermediate: "text-amber-700 dark:text-amber-300 bg-amber-500/10",
  advanced: "text-rose-700 dark:text-rose-300 bg-rose-500/10",
} as const;
const statusLabel = { stable: "稳定", beta: "Beta", draft: "草稿" } as const;

export default function ModuleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error } = usePortalData();
  const [deps, setDeps] = useState<ModuleDependency[]>([]);
  const [careers, setCareers] = useState<CareerPath[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadModuleDependencies(), loadCareerPaths()]).then(([d, c]) => {
      if (!cancelled) {
        setDeps(d);
        setCareers(c);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const module = data?.modules.find((m) => m.slug === slug);

  useEffect(() => {
    if (module) {
      document.title = `${module.title} | OpenSkill Galaxy`;
    } else if (data) {
      document.title = "未找到模块 | OpenSkill Galaxy";
    }
  }, [module, data]);

  if (error) return <ErrorNotice message={error} />;
  if (!data) {
    return (
      <div className="space-y-8 animate-pulse py-4 max-w-4xl">
        <div className="h-4 bg-surface-2 rounded w-52" />
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-2xl bg-surface-2" />
          <div className="space-y-3 flex-1 min-w-0">
            <div className="h-8 bg-surface-2 rounded-xl w-64 max-w-full" />
            <div className="h-4 bg-surface-2 rounded-lg w-96 max-w-full" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl border border-line bg-surface-2" />
          ))}
        </div>
      </div>
    );
  }
  if (!module) {
    return (
      <div className="space-y-4">
        <p className="text-muted">未找到模块：{slug}</p>
        <Link className="btn-ghost" to="/modules">返回模块列表</Link>
      </div>
    );
  }

  const category = data.categories.find((c) => c.id === module.category);
  const relatedPaths = data.paths.filter((p) => p.modules.includes(module.id));
  const c = colorFromId(module.category);

  const modByRef = buildModuleResolver(data.modules);
  const depEntry = deps.find((d) => d.module === module.slug || d.module === module.id);
  const prerequisites = depEntry ? resolveModules(depEntry.dependsOn, modByRef) : [];
  const nextModules = resolveModules(
    deps
      .filter((d) => d.dependsOn.includes(module.slug) || d.dependsOn.includes(module.id))
      .map((d) => d.module),
    modByRef
  );

  const relatedCareers = careers.filter((cr) =>
    [
      ...cr.requiredModules,
      ...cr.recommendedModules,
      ...cr.projectModules,
      ...cr.interviewModules,
    ].some((ref) => modByRef.get(ref)?.id === module.id)
  );

  const meta = [
    { label: "讲义预计用时", value: formatStudyTime(module.lessonMinutes) },
    { label: "内容维护者", value: module.authors.join(", ") || "社区贡献" },
    { label: "最近更新", value: module.updatedAt },
  ];

  return (
    <article className="space-y-12 max-w-4xl">
      {/* Breadcrumb */}
      <nav aria-label="面包屑导航" className="flex items-center gap-2 text-xs text-subtle font-medium min-w-0">
        <Link to="/" className="hover:text-body transition shrink-0">首页</Link>
        <span className="shrink-0">/</span>
        <Link to="/modules" className="hover:text-body transition shrink-0">模块</Link>
        <span className="shrink-0">/</span>
        <span className="text-muted truncate">{module.title}</span>
      </nav>

      {/* Header */}
      <header className="index-heading space-y-5">
        <div className="flex items-start gap-4">
          <span
            className="inline-flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl text-xl sm:text-2xl font-bold"
            style={{ background: c.soft, color: c.fg }}
          >
            {monogram(module.title)}
          </span>
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {category && (
                <Link
                  to={`/modules?category=${category.id}`}
                  className="rounded-md px-2 py-0.5 text-[11px] font-semibold hover:opacity-90 transition"
                  style={{ background: c.soft, color: c.fg }}
                >
                  {category.name}
                </Link>
              )}
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${levelColor[module.level]}`}>
                {levelLabel[module.level]}
              </span>
              <span className="tag">{statusLabel[module.status]}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-body leading-tight">
              {module.title}
            </h1>
          </div>
        </div>
        <p className="text-base text-muted max-w-3xl leading-relaxed">{module.summary}</p>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {module.url && (
            <a className="btn-primary" href={module.url} target="_blank" rel="noreferrer">
              进入模块学习 <IconArrowRight size={16} />
            </a>
          )}
          {module.repoUrl && (
            <a className="btn-ghost" href={module.repoUrl} target="_blank" rel="noreferrer">
              <IconGithub size={16} /> GitHub 仓库
            </a>
          )}
        </div>

        {/* Meta stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {meta.map((m) => (
            <div key={m.label} className="card px-4 py-3">
              <div className="text-[11px] font-medium text-subtle uppercase tracking-wider">{m.label}</div>
              <div className="text-sm font-semibold text-body mt-1 truncate">{m.value}</div>
            </div>
          ))}
        </div>
      </header>

      {/* Topics */}
      {module.topics.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-body">
            <IconLayers size={18} className="text-brand" /> 核心学习主题
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {module.topics.map((t) => (
              <li key={t} className="card flex items-center gap-3 px-4 py-3 text-sm font-medium text-body">
                <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Prerequisites & Next Modules */}
      {(prerequisites.length > 0 || nextModules.length > 0 || depEntry?.note) && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-body">
              <IconRoute size={18} className="text-brand" /> 前置基础与后续进阶
            </h2>
            {depEntry?.note && (
              <span className="tag tag-accent">{depEntry.note}</span>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {prerequisites.length > 0 && (
              <div className="card p-5 space-y-3">
                <h3 className="text-xs font-semibold text-subtle uppercase tracking-wider">
                  建议前置基础
                </h3>
                <div className="flex flex-wrap gap-2">
                  {prerequisites.map((pm) => (
                    <Link
                      key={pm.id}
                      to={`/modules/${pm.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-body hover:border-line-strong hover:text-brand transition"
                    >
                      {pm.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {nextModules.length > 0 && (
              <div className="card p-5 space-y-3">
                <h3 className="text-xs font-semibold text-subtle uppercase tracking-wider">
                  后续进阶方向
                </h3>
                <div className="flex flex-wrap gap-2">
                  {nextModules.map((nm) => (
                    <Link
                      key={nm.id}
                      to={`/modules/${nm.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-body hover:border-line-strong hover:text-brand transition"
                    >
                      {nm.title} <IconArrowRight size={12} />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tags */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-body">相关检索标签</h2>
        <div className="flex flex-wrap gap-2">
          {module.tags.map((t) => (
            <Link
              key={t}
              to={`/modules?q=${encodeURIComponent(t)}`}
              className="tag hover:border-line-strong hover:text-body transition"
            >
              {t}
            </Link>
          ))}
        </div>
      </section>

      {/* Related paths */}
      {relatedPaths.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-body">
            <IconRoute size={18} className="text-brand" /> 关联通关路径
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {relatedPaths.map((p) => (
              <Link key={p.id} to={`/paths#${p.slug}`} className="card-hover p-5 space-y-2 block">
                <h3 className="text-sm font-semibold text-body">{p.title}</h3>
                <p className="text-xs text-muted leading-relaxed line-clamp-2">{p.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related careers */}
      {relatedCareers.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-subtle uppercase tracking-wider">
            适配职业方向
          </h2>
          <div className="flex flex-wrap gap-2">
            {relatedCareers.map((cr) => (
              <Link
                key={cr.id}
                to={`/paths?tab=careers#${cr.id}`}
                className="tag hover:border-line-strong hover:text-brand transition"
              >
                {cr.title}
              </Link>
            ))}
          </div>
        </section>
      )}

      {module.url && (
        <section className="card flex flex-col sm:flex-row sm:items-center gap-4 justify-between p-6">
          <div>
            <h3 className="text-base font-semibold text-body">准备好开始学习了吗？</h3>
            <p className="text-sm text-muted mt-1">进入独立模块站，开启课程、题库与模拟考试。</p>
          </div>
          <a className="btn-primary shrink-0" href={module.url} target="_blank" rel="noreferrer">
            <IconExternal size={16} /> 打开模块站
          </a>
        </section>
      )}
    </article>
  );
}
