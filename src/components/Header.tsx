import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import SearchBox from "./SearchBox";
import { collectProgressBackup, restoreProgressBackup } from "../utils/progressBackup";
import { loadAll } from "../data/loaders";
import { useModalA11y } from "../hooks/useModalA11y";
import {
  IconLogo,
  IconSun,
  IconMoon,
  IconCloud,
  IconArchive,
  IconMenu,
  IconClose,
} from "./icons";

// Appwrite SDK 体积大且大多数访客用不到，按需加载
const AppwriteModal = lazy(() => import("./AppwriteModal"));

const navItems = [
  { to: "/", label: "首页" },
  { to: "/modules", label: "技能模块" },
  { to: "/paths", label: "学习路径" },
  { to: "/about", label: "关于" },
];

function BackupModal({
  onClose,
  moduleCount,
}: {
  onClose: () => void;
  moduleCount?: number;
}) {
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const panelRef = useModalA11y(onClose);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    setError("");
    setSuccess("");
    try {
      const backup = collectProgressBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `openskill_galaxy_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSuccess("备份文件已导出");
    } catch (e: unknown) {
      setError(e instanceof Error ? `导出失败：${e.message}` : "导出失败");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    setSuccess("");
    try {
      const count = restoreProgressBackup(JSON.parse(await file.text()));
      setSuccess(`操作成功，已恢复 ${count} 条记录，正在重新载入…`);
      setTimeout(() => window.location.reload(), 800);
    } catch (err) {
      setError(err instanceof Error ? `导入失败：${err.message}` : "导入失败，请检查备份文件");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-modal-title"
        className="card w-[380px] max-w-full max-h-[90dvh] overflow-y-auto p-6 relative flex flex-col gap-5"
        style={{ boxShadow: "var(--shadow-lg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="icon-btn absolute right-4 top-4"
          type="button"
          aria-label="关闭"
        >
          <IconClose size={16} />
        </button>
        <div>
          <h3 id="backup-modal-title" className="text-base font-semibold text-body">
            备份与同步
          </h3>
          <p className="text-xs text-muted mt-1">
            导出或恢复你在{moduleCount ? `全站 ${moduleCount} 个` : "全站"}模块的完整学习进度与收藏夹数据。
          </p>
        </div>

        {error && (
          <div role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg">
            {success}
          </div>
        )}

        <div className="flex flex-col gap-3">
          <button onClick={handleExport} className="btn-primary w-full text-sm" type="button">
            导出进度备份 (.json)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-ghost w-full text-sm text-center"
          >
            导入进度备份 (.json)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}

export default function Header() {
  const [theme, setTheme] = useState(() => document.documentElement.classList.contains("dark") ? "dark" : "light");
  const [showBackup, setShowBackup] = useState(false);
  const [showAppwrite, setShowAppwrite] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [moduleCount, setModuleCount] = useState<number | undefined>(undefined);
  const headerRef = useRef<HTMLElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme !== "dark");
    try { localStorage.setItem("theme", theme); } catch { /* Theme still applies for this visit. */ }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    loadAll()
      .then((d) => {
        if (!cancelled) setModuleCount(d.modules.length);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        mobileMenuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [mobileNavOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className="app-bar sticky top-0 z-30 border-b border-line bg-page"
      >
        <div className="container-page flex h-16 items-center gap-2 sm:gap-4 lg:gap-6">
          <button
            ref={mobileMenuBtnRef}
            onClick={() => setMobileNavOpen((v) => !v)}
            className="icon-btn md:hidden"
            type="button"
            aria-label={mobileNavOpen ? "关闭导航菜单" : "打开导航菜单"}
            aria-controls={mobileNavOpen ? "portal-mobile-navigation" : undefined}
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
          </button>
          <Link to="/" aria-label="OpenSkill Galaxy 首页" className="flex min-h-11 min-w-11 justify-center items-center gap-2.5 shrink-0 group">
            <span className="inline-flex h-9 w-9 items-center justify-center brand-mark bg-accent text-white">
              <IconLogo size={20} />
            </span>
            <span className="text-body tracking-tight text-[15px] font-bold hidden sm:block whitespace-nowrap">
              OpenSkill Galaxy
            </span>
          </Link>

          <nav className="portal-navigation hidden md:flex items-center gap-1 shrink-0" aria-label="主导航">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  `px-2.5 lg:px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? "text-body bg-surface-2"
                      : "text-muted hover:text-body hover:bg-surface-2"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 max-w-xs justify-end">
            <div className="min-w-0 flex-1" onFocus={() => setMobileNavOpen(false)}>
              <SearchBox />
            </div>
            <button
              onClick={() => setShowAppwrite(true)}
              className="icon-btn hidden sm:inline-flex"
              title="Appwrite 云端数据同步与认证"
              type="button"
              aria-label="云同步"
            >
              <IconCloud size={17} />
            </button>
            <button
              onClick={() => { setMobileNavOpen(false); setShowBackup(true); }}
              className="icon-btn"
              title="本地 JSON 进度备份"
              type="button"
              aria-label="备份"
            >
              <IconArchive size={17} />
            </button>
            <button
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="icon-btn"
              title={theme === "dark" ? "切换至亮色模式" : "切换至暗色模式"}
              type="button"
              aria-label="切换主题"
            >
              {theme === "dark" ? <IconSun size={17} /> : <IconMoon size={17} />}
            </button>
          </div>
        </div>
        {mobileNavOpen && (
          <nav
            id="portal-mobile-navigation"
            aria-label="移动端导航"
            className="md:hidden border-t border-line bg-page px-4 py-2 flex flex-col gap-1 animate-fade-in"
          >
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? "text-body bg-surface-2"
                      : "text-muted hover:text-body hover:bg-surface-2"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <div className="border-t border-line mt-1 pt-2 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setShowAppwrite(true);
                }}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-muted hover:text-body hover:bg-surface-2 text-left transition-colors duration-200"
              >
                <IconCloud size={16} />
                Appwrite 云端同步
              </button>
            </div>
          </nav>
        )}
      </header>
      {showBackup && <BackupModal moduleCount={moduleCount} onClose={() => setShowBackup(false)} />}
      {showAppwrite && (
        <Suspense fallback={null}>
          <AppwriteModal
            moduleCount={moduleCount}
            fallbackFocusRef={mobileMenuBtnRef}
            onClose={() => setShowAppwrite(false)}
          />
        </Suspense>
      )}
    </>
  );
}
