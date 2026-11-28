import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Module, SearchResult } from "../types";
import { buildSearchIndex, search } from "../search/search";
import { loadAll, loadGlobalSearchIndex, loadCareerPaths, loadCapabilityMap } from "../data/loaders";
import { IconSearch } from "./icons";

export default function SearchBox() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [metaIndex, setMetaIndex] = useState<SearchResult[]>([]);
  const [globalResults, setGlobalResults] = useState<SearchResult[]>([]);
  const [loadingGlobal, setLoadingGlobal] = useState(false);
  const [globalError, setGlobalError] = useState(false);

  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const globalLoadedRef = useRef(false);
  const globalLoadingRef = useRef(false);
  const globalErrorRef = useRef(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    Promise.all([loadAll(), loadCareerPaths(), loadCapabilityMap()])
      .then(([data, careers, capabilities]) => {
        if (!unmountedRef.current) setMetaIndex(buildSearchIndex({ ...data, careers, capabilities }));
      })
      .catch(() => {});
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  async function ensureGlobalIndex() {
    if (globalLoadedRef.current || globalLoadingRef.current) return;
    globalLoadingRef.current = true;
    globalErrorRef.current = false;
    setLoadingGlobal(true);
    setGlobalError(false);
    try {
      const [data, globalItems] = await Promise.all([
        loadAll(),
        loadGlobalSearchIndex(),
      ]);
      if (unmountedRef.current) return;

      const modBySlug = new Map<string, Module>(data.modules.map((m) => [m.slug, m]));
      const modByIdSorted = [...data.modules].sort((a, b) => b.id.length - a.id.length);

      const formatted: SearchResult[] = (globalItems || []).flatMap((item) => {
        const mod =
          (item.moduleSlug ? modBySlug.get(item.moduleSlug) : undefined) ||
          modByIdSorted.find((m) => typeof item.id === "string" && item.id.startsWith(m.id + "-"));
        if (!mod || !mod.url) return [];
        const cleanUrl = mod.url.endsWith("/") ? mod.url : mod.url + "/";
        const pagePath =
          item.type === "question" ? `/questions/${item.slug}` : `/lessons/${item.slug}`;
        return [
          {
            type: item.type,
            id: item.id,
            title: item.title,
            summary: item.summary,
            url: `${cleanUrl}?page=${encodeURIComponent(pagePath)}`,
            moduleTitle: item.moduleTitle || mod.title,
            activityTitle: item.activityTitle,
          },
        ];
      });

      globalLoadedRef.current = true;
      globalErrorRef.current = false;
      setGlobalResults(formatted);
    } catch {
      globalErrorRef.current = true;
      if (!unmountedRef.current) {
        setGlobalError(true);
      }
    } finally {
      globalLoadingRef.current = false;
      if (!unmountedRef.current) {
        setLoadingGlobal(false);
      }
    }
  }

  const results = useMemo(
    () => search([...metaIndex, ...globalResults], query, 8),
    [metaIndex, globalResults, query]
  );

  useEffect(() => {
    function handleShortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !document.querySelector('[aria-modal="true"]')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (open && activeIndex >= 0) {
      document.getElementById(`portal-search-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, activeIndex]);

  function go(r: SearchResult) {
    setQuery("");
    setOpen(false);
    if (r.type !== "lesson" && r.type !== "question") {
      navigate(r.url);
    } else {
      window.location.href = r.url;
    }
  }

  const typeLabel: Record<SearchResult["type"], string> = {
    module: "模块",
    path: "路径",
    category: "分类",
    lesson: "课时",
    career: "职业",
    capability: "能力",
    question: "测试题",
  };

  const typeColor: Record<SearchResult["type"], string> = {
    module: "bg-accent-soft text-brand",
    path: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
    category: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    lesson: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    career: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
    capability: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
    question: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  };

  const dropdownClass =
    "fixed inset-x-4 top-[4.5rem] z-40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[440px] sm:max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface backdrop-blur-xl shadow-[var(--shadow-lg)] overflow-hidden";

  return (
    <div className="relative">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => {
            void ensureGlobalIndex();
            if (query.trim().length > 0) setOpen(true);
          }}
          onClick={() => setOpen(Boolean(query.trim()))}
          onChange={(e) => {
            if (
              !globalLoadedRef.current &&
              !globalLoadingRef.current &&
              !globalError &&
              !globalErrorRef.current
            ) {
              void ensureGlobalIndex();
            }
            setQuery(e.target.value);
            setOpen(Boolean(e.target.value.trim()));
            setActiveIndex(-1);
          }}
          onBlur={() => {
            setOpen(false);
            setActiveIndex(-1);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              setActiveIndex(-1);
              return;
            }
            if (results.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((i) => (i + 1) % results.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              go(results[activeIndex] ?? results[0]);
            }
          }}
          placeholder="搜全站"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={open && results.length ? "portal-search-results" : undefined}
          aria-activedescendant={open && results[activeIndex] ? `portal-search-option-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-label="全站搜索"
          className="input pl-9 pr-3 lg:pr-14 py-2 text-base sm:text-sm"
        />
        <span className="absolute left-3 text-subtle pointer-events-none">
          <IconSearch size={16} />
        </span>
        <span className="hidden lg:inline absolute right-2.5 text-[10px] font-medium text-subtle border border-line rounded px-1.5 py-0.5 pointer-events-none select-none">
          {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl+K"}
        </span>
      </div>

      {open && results.length > 0 && (
        <ul
          id="portal-search-results"
          role="listbox"
          aria-label="搜索结果"
          className={`${dropdownClass} p-1.5 space-y-0.5 max-h-[70vh] overflow-y-auto`}
        >
          {loadingGlobal && (
            <li className="px-3 py-1.5 text-[11px] text-subtle">
              正在加载全站讲义与题库索引…
            </li>
          )}
          {globalError && (
            <li className="px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
              全站课时索引暂不可用，当前展示模块与路径匹配结果
            </li>
          )}
          {results.map((r, i) => (
            <li
              key={`${r.type}-${r.id}`} id={`portal-search-option-${i}`}
              role="option" aria-selected={i === activeIndex}
            >
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(r)}
                className={`flex w-full items-start gap-2 sm:gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-surface-2 ${i === activeIndex ? "bg-surface-2" : ""}`}
              >
                <span className={`mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${typeColor[r.type]}`}>
                  {typeLabel[r.type]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="block text-sm text-body font-medium truncate">{r.title}</span>
                    {r.moduleTitle && (
                      <span className="shrink-0 text-[10px] text-brand font-medium px-1.5 py-0.5 rounded bg-accent-soft max-w-[38%] truncate">
                        {r.moduleTitle}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-muted truncate mt-0.5">{r.summary}</span>
                  {r.activityTitle && (
                    <span className="block text-[11px] text-emerald-700 dark:text-emerald-300 truncate mt-0.5">
                      可运行实作 · {r.activityTitle}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && results.length === 0 && (
        <div role="status" className={`${dropdownClass} p-4 text-xs text-muted`}>
          {loadingGlobal
            ? "正在加载全站讲义与题库索引…"
            : globalError
            ? "全站课时索引加载失败，未在模块/路径/分类中找到匹配结果。"
            : "未找到匹配结果"}
        </div>
      )}
    </div>
  );
}
