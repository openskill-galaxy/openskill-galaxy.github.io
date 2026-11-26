import { useEffect, useState } from "react";
import { loadGlobalSearchIndex, type GlobalSearchItem } from "../data/loaders";
import type { Module } from "../types";

function ActivityList({ modules }: { modules: Module[] }) {
  const [activities, setActivities] = useState<GlobalSearchItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [share, setShare] = useState<{ url: string; copied: boolean } | null>(null);
  const url = window.location.href;

  useEffect(() => {
    let active = true;
    setFailed(false);
    loadGlobalSearchIndex().then((rows) => {
      if (active) setActivities(rows.filter((row) => row.type === "lesson" && row.activityTitle));
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setShare({ url, copied: true });
    } catch {
      setShare({ url, copied: false });
    }
  }

  const groups = modules.map((module) => ({
    module,
    lessons: (activities ?? []).filter((item) => item.moduleSlug === module.slug),
  })).filter((group) => group.lessons.length);
  const count = groups.reduce((total, group) => total + group.lessons.length, 0);

  return (
    <section className="mt-3 space-y-3" aria-label="可运行实作">
      {failed ? <p role="status" className="text-sm text-muted">
        暂时无法载入实作目录。 <button type="button" className="text-brand underline"
          onClick={() => setAttempt((value) => value + 1)}>重新加载实作</button>
      </p> : !activities ? <p role="status" className="text-sm text-muted">正在载入实作…</p> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p role="status" className="text-muted">{count ? `当前筛选下有 ${count} 项可运行实作`
              : "当前筛选下没有可运行实作，可调整模块分类、难度或关键词。"}</p>
            <button type="button" className="btn-ghost text-xs" onClick={copyLink}>复制目录链接</button>
          </div>
          {share?.url === url && (share.copied
            ? <p className="text-xs text-muted" role="status">已复制目录链接</p>
            : <label className="block text-xs text-muted">复制此地址
              <input readOnly autoFocus value={url} onFocus={(event) => event.target.select()}
                className="input mt-1 w-full text-base" />
            </label>)}
          {groups.map(({ module, lessons }) => (
            <div key={module.id}>
              <h3 className="text-sm font-semibold text-body">{module.title}</h3>
              <ul className="divide-y divide-line">
                {lessons.map((item) => (
                  <li key={item.id}>
                    <a className="block py-2 text-sm hover:text-brand"
                      href={"/" + encodeURIComponent(module.slug) + "/?page=" + encodeURIComponent("/lessons/" + item.slug) + "#lesson-activity"}>
                      <span className="font-medium">{item.activityTitle}</span>
                      <span className="block text-xs text-muted">{item.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

export default function RunnableActivities({ modules, open, onOpenChange }: {
  modules: Module[];
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  return (
    <details className="border-y border-line py-3" open={open} onToggle={(event) => {
      if (event.currentTarget.open !== open) onOpenChange(event.currentTarget.open);
    }}>
      <summary className="cursor-pointer text-sm font-semibold text-body">找可运行实作</summary>
      {open && <ActivityList modules={modules} />}
    </details>
  );
}
