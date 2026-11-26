import { useEffect, useState } from "react";
import { loadPlatformStats, usePortalData } from "../data/loaders";
import type { PlatformStats } from "../types";
import { IconArrowRight, IconGithub } from "../components/icons";

const stack = [
  "Vite + React + TypeScript",
  "Tailwind CSS",
  "React Router",
  "纯静态 JSON 数据",
  "GitHub Actions CI/CD",
  "GitHub Pages 静态托管",
];

export default function AboutPage() {
  const { data } = usePortalData();
  const [stats, setStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    document.title = "关于我们 | OpenSkill Galaxy";
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadPlatformStats().then((s) => {
      if (!cancelled && s) setStats(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const moduleCount = stats?.moduleCount ?? data?.modules.length;
  const scaleItems: { label: string; value: string | number }[] = [
    ...(moduleCount ? [{ label: "技能模块", value: moduleCount }] : []),
    ...(stats
      ? [
          { label: "系统课程", value: stats.totalCourses },
          { label: "讲义篇数", value: stats.totalLessons },
          { label: "练习题", value: stats.totalQuestions.toLocaleString() },
          { label: "模拟试卷", value: stats.totalExams },
          { label: "核心知识点", value: stats.totalKnowledgePoints.toLocaleString() },
        ]
      : []),
  ];

  return (
    <article className="space-y-8 max-w-3xl">
      <header className="index-heading space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-body">关于 OpenSkill Galaxy</h1>
        <p className="text-sm text-muted">开放技能星河的愿景、体系架构与技术底座介绍。</p>
      </header>

      <section className="card p-6 md:p-8 space-y-4 text-sm text-muted leading-relaxed">
        <p>
          <strong className="text-body font-semibold">OpenSkill Galaxy（开放技能星河）</strong>{" "}
          是一个由社区共建的模块化静态技能学习与自测平台。平台秉持「学练一体、开箱即用、免后端维护」的理念，
          每一个技能模块都是独立、可自由组合、高度可复用的学习单元。
        </p>
        <p>
          本门户站作为官方总入口，汇总了分布在 GitHub 组织下的全部{" "}
          {moduleCount ? `${moduleCount} 个` : ""}学习仓库。
          课程和题库随站点以静态文件发布。联网打开主站或技能模块并完成离线缓存后，即可离线访问该站点。
          学习进度保存在当前浏览器中，使用 Appwrite 跨设备同步时需要联网。
        </p>
      </section>

      {scaleItems.length > 0 && (
        <section className="card p-6 md:p-8 space-y-4">
          <h2 className="text-base font-semibold text-body">平台资源规模</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {scaleItems.map((item) => (
              <div key={item.label} className="rounded-xl border border-line bg-surface-2 px-4 py-3">
                <div className="text-xl sm:text-2xl font-bold text-body tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-subtle mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card p-6 md:p-8 space-y-4">
        <h2 className="text-base font-semibold text-body">精简现代的技术栈</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-muted">
          {stack.map((s) => (
            <li key={s} className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
              {s}
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-6 md:p-8 space-y-4">
        <h2 className="text-base font-semibold text-body">参与社区共建</h2>
        <p className="text-sm text-muted leading-relaxed">
          OpenSkill Galaxy 是一个完全开源、由社区驱动的共建项目。
          无论你想提交全新方向的技能模块、规划更合理的学习路线，还是修补现有的题库与讲义缺陷，都非常欢迎。
        </p>
        <div>
          <a className="btn-primary" href="https://github.com/openskill-galaxy" target="_blank" rel="noreferrer">
            <IconGithub size={16} /> 前往 GitHub 参与贡献 <IconArrowRight size={15} />
          </a>
        </div>
      </section>

      <section className="card p-6 md:p-8 space-y-2 text-sm text-muted">
        <h2 className="text-xs font-semibold text-subtle tracking-wider uppercase">许可协议</h2>
        <p className="leading-relaxed">
          本平台内容与工程底座遵循开源的 <strong className="text-body font-semibold">MIT License</strong> 协议发布。
          你可以自由复制、分发、修改和构建新版本，唯需在复用时附带原作者版权声明。
        </p>
      </section>
    </article>
  );
}
