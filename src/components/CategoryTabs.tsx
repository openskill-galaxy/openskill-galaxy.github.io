import { useEffect, useRef } from "react";
import type { Category } from "../types";

interface Props {
  categories: Category[];
  active: string; // category id or "all"
  counts?: Record<string, number>;
  onSelect: (id: string) => void;
}

export default function CategoryTabs({ categories, active, counts, onSelect }: Props) {
  const tabs = [{ id: "all", name: "全部" }, ...categories];
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!list || !selected || list.scrollWidth <= list.clientWidth) return;
    const item = selected.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (item.left < bounds.left) list.scrollLeft += item.left - bounds.left;
    else if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right;
  }, [active]);
  return (
    <div ref={listRef} role="group" aria-label="按学科筛选" className="flex gap-2 overflow-x-auto flex-nowrap sm:flex-wrap pb-1 sm:pb-0">
      {tabs.map((t) => {
        const isActive = active === t.id;
        const c = counts?.[t.id];
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelect(t.id)}
            aria-pressed={isActive}
            className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              isActive
                ? "bg-accent text-white shadow-[var(--shadow-accent)]"
                : "text-muted bg-surface border border-line hover:border-line-strong hover:text-body"
            }`}
          >
            {t.name}
            {typeof c === "number" && (
              <span
                className={`rounded px-1.5 text-[11px] tabular-nums ${
                  isActive ? "bg-white/20 text-white" : "bg-surface-2 text-subtle"
                }`}
              >
                {c}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
