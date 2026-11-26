import { formatStudyTime } from "../utils/studyTime";
import { Link } from "react-router-dom";
import type { Module } from "../types";
import { monogram, IconArrowRight, IconClock } from "./icons";

const levelLabel: Record<Module["level"], string> = {
  beginner: "入门",
  intermediate: "进阶",
  advanced: "高阶",
};

const statusLabel: Record<Module["status"], string> = {
  stable: "稳定",
  beta: "试用",
  draft: "草稿",
};

export default function ModuleCard({ module }: { module: Module }) {
  return (
    <article className="catalog-row">
      <Link to={`/modules/${module.slug}`} className="catalog-row-link">
        <span className="catalog-mark" aria-hidden="true">{monogram(module.title)}</span>
        <div className="catalog-row-copy">
          <h3>{module.title}</h3>
          <p>{module.summary}</p>
        </div>
      </Link>
      <div className="catalog-row-meta">
        <span className="catalog-level tag">{levelLabel[module.level]}</span>
        {module.status !== "stable" && <span className="tag">{statusLabel[module.status]}</span>}
        <span className="catalog-duration"><IconClock size={14} /> 讲义{formatStudyTime(module.lessonMinutes)}</span>
      </div>
      {module.url && (
        <a href={module.url} target="_blank" rel="noreferrer"
          aria-label={`进入 ${module.title} 模块`} className="catalog-enter">
          进入模块 <IconArrowRight size={16} />
        </a>
      )}
    </article>
  );
}
