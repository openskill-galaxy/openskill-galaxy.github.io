import { useEffect, useState } from "react";
import { loadGlobalSearchIndex } from "../data/loaders";
import type { Module } from "../types";
import { readModuleHistories, resolveResumeItems, type ResumeItem } from "../utils/continueLearning";
import { IconArrowRight } from "./icons";

export default function ContinueLearning({ modules }: { modules: Module[] }) {
  const [items, setItems] = useState<ResumeItem[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let version = 0;
    async function refresh() {
      const request = ++version;
      const histories = readModuleHistories(modules);
      if (!histories.length) {
        setItems([]);
        setUnavailable(false);
        return;
      }
      try {
        const index = await loadGlobalSearchIndex();
        if (request !== version) return;
        setItems(resolveResumeItems(histories, index));
        setUnavailable(false);
      } catch {
        if (request === version) setUnavailable(true);
      }
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === null || /:(progress|last-lesson|skip-legacy)$/.test(event.key)) void refresh();
    }
    void refresh();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("pageshow", refresh);
    return () => {
      version++;
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("pageshow", refresh);
    };
  }, [modules, attempt]);

  if (!items.length && !unavailable) return null;
  return (
    <section aria-labelledby="resume-title" className="mt-8 border-t border-line pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="resume-title" className="text-lg font-semibold tracking-tight text-body">继续学习</h2>
        {items.length > 3 && (
          <button type="button" aria-expanded={expanded} aria-controls="resume-list" className="text-sm text-brand hover:underline"
            onClick={() => setExpanded((value) => !value)}>
            {expanded ? "收起" : `查看全部 ${items.length} 个模块`}
          </button>
        )}
      </div>
      {unavailable ? (
        <p role="status" className="mt-3 text-sm text-muted">
          暂时无法读取课时目录。{" "}
          <button type="button" className="text-brand hover:underline" onClick={() => setAttempt((n) => n + 1)}>重试</button>
        </p>
      ) : (
        <ul id="resume-list" className="mt-2 divide-y divide-line">
          {(expanded ? items : items.slice(0, 3)).map(({ module, lesson, action, completed, total }) => (
            <li key={module.slug}>
              <a href={`/${encodeURIComponent(module.slug)}/?page=${encodeURIComponent("/lessons/" + lesson.slug)}`}
                className="group flex items-center gap-3 rounded-md py-3 text-body">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-3 text-xs text-muted">
                    <span className="font-medium">{module.title}</span>
                    <span>已完成 {completed} / {total} 课时</span>
                  </span>
                  <span className="mt-1 block text-sm font-semibold group-hover:text-brand">{lesson.title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-brand">
                  {action}<IconArrowRight size={14} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
