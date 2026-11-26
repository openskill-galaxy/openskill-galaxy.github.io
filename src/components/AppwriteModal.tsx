import { useEffect, useState, type RefObject } from "react";
import { navigateTabList } from "../utils/tabNavigation";
import { IconClose } from "./icons";
import { useModalA11y } from "../hooks/useModalA11y";
import {
  getCurrentUser,
  loginAnonymous,
  loginEmail,
  registerEmail,
  logoutUser,
  pushProgressToCloud,
  pullProgressFromCloud,
  getAppwriteConfig,
  saveAppwriteConfig,
} from "../services/appwrite";

interface Props {
  onClose: () => void;
  moduleCount?: number;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

export default function AppwriteModal({ onClose, moduleCount, fallbackFocusRef }: Props) {
  const [activeTab, setActiveTab] = useState<"sync" | "auth" | "config">("sync");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Auth Inputs
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isRegister, setIsRegister] = useState(false);

  // Config Inputs
  const [endpoint, setEndpoint] = useState("");
  const [projectId, setProjectId] = useState("");
  const panelRef = useModalA11y(onClose, { fallbackFocusRef });

  useEffect(() => {
    fetchUser();
    const conf = getAppwriteConfig();
    setEndpoint(conf.endpoint);
    setProjectId(conf.projectId);
  }, []);

  async function fetchUser() {
    const u = await getCurrentUser();
    setUser(u);
  }

  async function handleAnonymous() {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await loginAnonymous();
      await fetchUser();
      setStatusMsg("已成功初始化 Appwrite 匿名会话！");
    } catch (e: any) {
      setErrorMsg(e.message || "匿名登录失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      if (isRegister) {
        await registerEmail(email, password, name);
        setStatusMsg("注册并登录成功！");
      } else {
        await loginEmail(email, password);
        setStatusMsg("登录成功！");
      }
      await fetchUser();
      setActiveTab("sync");
    } catch (e: any) {
      setErrorMsg(e.message || "身份验证失败，请检查凭据");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await logoutUser();
      setUser(null);
      setStatusMsg("已退出会话");
    } catch (e: any) {
      setErrorMsg(e.message || "退出失败");
    } finally {
      setLoading(false);
    }
  }

  async function handlePush() {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await pushProgressToCloud();
      setStatusMsg("✓ 本地全站学习进度已成功推送上云 (Appwrite Cloud)");
    } catch (e: any) {
      setErrorMsg(e.message || "同步失败");
    } finally {
      setLoading(false);
    }
  }

  async function handlePull() {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await pullProgressFromCloud();
      setStatusMsg("✓ 云端数据已拉取并融合至本地！页面即刻重载…");
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (e: any) {
      setErrorMsg(e.message || "拉取失败");
    } finally {
      setLoading(false);
    }
  }

  function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    saveAppwriteConfig(endpoint, projectId);
    setStatusMsg("配置已保存！正在重新连接...");
    setTimeout(() => {
      window.location.reload();
    }, 800);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="appwrite-modal-title"
        className="card w-full max-w-md p-6 relative flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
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
          <h3 id="appwrite-modal-title" className="text-base font-semibold text-body">
            Appwrite 云端集成
          </h3>
          <p className="text-xs text-muted mt-0.5">
            无缝同步{moduleCount ? `全站 ${moduleCount} 个` : "全站"}模块的学习进度与答题记录
          </p>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center justify-between border-y border-line py-2 text-xs">
          <span className="text-subtle">当前状态</span>
          {user ? (
            <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {user.email ? user.email : `匿名用户 (${user.$id.slice(0, 8)}...)`}
            </span>
          ) : (
            <span className="text-amber-700 dark:text-amber-300 font-medium">未连接 / 离线模式</span>
          )}
        </div>

        {/* Tabs */}
        <div onKeyDown={navigateTabList} role="tablist" aria-label="Appwrite 功能切换" className="flex rounded-lg bg-surface-2 p-1 border border-line text-xs">
          {([["sync", "云端同步"], ["auth", "账户验证"], ["config", "配置端点"]] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`appwrite-tab-${key}`}
              aria-controls="appwrite-panel"
              tabIndex={activeTab === key ? 0 : -1}
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 py-1.5 rounded-md transition font-medium ${
                activeTab === key ? "bg-accent text-white shadow-sm" : "text-muted hover:text-body"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Feedback Messages */}
        {errorMsg && (
          <div role="alert" className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-lg">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div role="status" className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg">
            {statusMsg}
          </div>
        )}

        <div id="appwrite-panel" role="tabpanel" aria-labelledby={`appwrite-tab-${activeTab}`}>
        {/* Tab 1: Sync */}
        {activeTab === "sync" && (
          <div className="space-y-3 py-1">
            <p className="text-xs text-muted leading-relaxed">
              将本地离线缓存的{moduleCount ? ` ${moduleCount} 个` : "全站"}模块的刷题记录、收藏的练习记录与练习成就同步至 Appwrite 云端数据库。
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={handlePush}
                disabled={loading}
                className="btn-primary w-full text-xs font-semibold py-2.5"
                type="button"
              >
                {loading ? "同步中..." : "📤 推送本地数据至 Appwrite 云端"}
              </button>
              <button
                onClick={handlePull}
                disabled={loading}
                className="btn-ghost w-full text-xs font-semibold py-2.5"
                type="button"
              >
                {loading ? "拉取中..." : "📥 从 Appwrite 云端恢复全站数据"}
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Auth */}
        {activeTab === "auth" && (
          <div className="space-y-3">
            {!user ? (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {isRegister && (
                  <div>
                    <label htmlFor="appwrite-auth-name" className="text-xs text-muted mb-1 block">
                      昵称
                    </label>
                    <input
                      id="appwrite-auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="您的称呼"
                      className="input"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="appwrite-auth-email" className="text-xs text-muted mb-1 block">
                    邮箱
                  </label>
                  <input
                    id="appwrite-auth-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="appwrite-auth-password" className="text-xs text-muted mb-1 block">
                    密码
                  </label>
                  <input
                    id="appwrite-auth-password"
                    type="password"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    minLength={isRegister ? 8 : undefined}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="包含至少8位字符"
                    className="input"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="submit" disabled={loading} className="btn-primary flex-1 text-xs font-semibold py-2">
                    {isRegister ? "注册并登录" : "登录 Appwrite"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegister(!isRegister)}
                    className="btn-ghost text-xs px-3 py-2"
                  >
                    {isRegister ? "切至登录" : "切至注册"}
                  </button>
                </div>
                <div className="border-t border-line pt-2">
                  <button
                    type="button"
                    onClick={handleAnonymous}
                    disabled={loading}
                    className="btn-ghost w-full text-xs text-muted py-1.5"
                  >
                    👤 一键开启 Appwrite 匿名会话
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3 text-center py-2">
                <p className="text-xs text-muted">您已使用 Appwrite 完成认证。</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loading}
                  className="btn-ghost text-rose-700 dark:text-rose-300 text-xs px-4 py-2"
                >
                  退出会话
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Config */}
        {activeTab === "config" && (
          <form onSubmit={handleSaveConfig} className="space-y-3">
            <div>
              <label htmlFor="appwrite-config-endpoint" className="text-xs text-muted mb-1 block">
                Appwrite Endpoint API URL
              </label>
              <input
                id="appwrite-config-endpoint"
                type="text"
                required
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="https://cloud.appwrite.io/v1"
                className="input font-mono"
              />
            </div>
            <div>
              <label htmlFor="appwrite-config-project" className="text-xs text-muted mb-1 block">
                Appwrite Project ID
              </label>
              <input
                id="appwrite-config-project"
                type="text"
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                placeholder="openskill-galaxy"
                className="input font-mono"
              />
            </div>
            <button type="submit" className="btn-primary w-full text-xs font-semibold py-2">
              保存配置并重连
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
