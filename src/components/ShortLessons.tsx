import { useEffect, useState } from "react";
import { loadGlobalSearchIndex, type GlobalSearchItem } from "../data/loaders";
import type { Module } from "../types";

export const timeLimits = [15, 30, 45];

interface Props {
  modules: Module[];
  limit: number | null;
  onLimitChange: (minutes: number | null) => void;
}

export default function ShortLessons({ modules, limit, onLimitChange }: Props) {
  const [lessons, setLessons] = useState<GlobalSearchItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [visibleCount, setVisibleCount] = useState(6);
  const open = limit !== null;

  useEffect(() => {
    if (!open || lessons) return;
    let current = true;
    setFailed(false);
    loadGlobalSearchIndex().then((rows) => {
      if (current) setLessons(rows.filter((row) => row.type === "lesson"));
    }).catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [open, attempt, lessons]);

  const eligibleModules = new Map(modules.map((item) => [item.slug, item]));
  const matches = (lessons || []).filter((item) => item.moduleSlug && eligibleModules.has(item.moduleSlug) &&
    item.estimatedMinutes && item.estimatedMinutes > 0 && limit && item.estimatedMinutes <= limit)
    .sort((a, b) => Number(a.estimatedMinutes) - Number(b.estimatedMinutes) || a.title.localeCompare(b.title, "zh-CN"));

  return (
    <details className="border-y border-line py-3" open={open} onToggle={(event) => {
      if (event.currentTarget.open !== open) onLimitChange(event.currentTarget.open ? timeLimits[0] : null);
    }}>
      <summary className="cursor-pointer text-sm font-semibold text-body">按可用时间找一讲</summary>
      {open && (
        <section className="mt-3 space-y-3" aria-label="按可用时间找一讲">
          <div className="flex flex-wrap gap-2" role="group" aria-label="本次可用时间">
            {timeLimits.map((minutes) => (
              <button type="button" key={minutes} aria-pressed={minutes === limit}
                className={minutes === limit ? "btn-primary text-xs" : "btn-ghost text-xs"}
                onClick={() => { setVisibleCount(6); onLimitChange(minutes); }}>{minutes} 分钟以内</button>
            ))}
          </div>
          {failed ? (
            <p className="text-sm text-muted">暂时无法载入讲义。 <button type="button" className="text-brand underline"
              onClick={() => setAttempt((count) => count + 1)}>重新加载讲义</button></p>
          ) : !lessons ? <p role="status" className="text-sm text-muted">正在载入讲义…</p> : (
            <>
              <p role="status" className="text-sm text-muted">{matches.length
                ? "当前筛选的模块中有 " + matches.length + " 节讲义符合时长"
                : "当前筛选的模块中没有符合时长的讲义，可增加时间或调整模块筛选。"}</p>
              <ul className="divide-y divide-line">
                {matches.slice(0, visibleCount).map((item) => (
                  <li key={item.id}>
                    <a className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm hover:text-brand"
                      href={'/' + encodeURIComponent(item.moduleSlug!) + '/?page=' + encodeURIComponent('/lessons/' + item.slug)}>
                      <span className="font-medium">{item.title}</span>
                      <span className="text-xs text-muted">{eligibleModules.get(item.moduleSlug!)?.title} · 约 {item.estimatedMinutes} 分钟</span>
                    </a>
                  </li>
                ))}
              </ul>
              {matches.length > visibleCount && <button type="button" className="btn-ghost text-sm"
                onClick={() => setVisibleCount((count) => count + 6)}>显示更多讲义</button>}
            </>
          )}
        </section>
      )}
    </details>
  );
}
