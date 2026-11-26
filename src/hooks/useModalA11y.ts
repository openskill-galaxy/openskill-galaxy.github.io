import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalA11yOptions {
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * 弹窗无障碍通用逻辑：
 * - Escape 关闭
 * - 打开时聚焦弹窗内首个可聚焦元素
 * - Tab / Shift+Tab 焦点限制在弹窗内部循环
 * - 关闭时还原焦点到触发元素（若触发元素已卸载则回退至 fallbackFocusRef）
 * - 锁定 body 背景滚动
 * 返回的 ref 请挂到弹窗内容容器（card）上。
 */
export function useModalA11y(onClose: () => void, options?: ModalA11yOptions) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const fallbackFocusRef = useRef(options?.fallbackFocusRef);
  fallbackFocusRef.current = options?.fallbackFocusRef;

  useEffect(() => {
    const prevActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getFocusable = (): HTMLElement[] => {
      if (!panelRef.current) return [];
      return Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement)
      );
    };

    const initial = getFocusable()[0];
    initial?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const list = getFocusable();
        if (list.length === 0) {
          e.preventDefault();
          return;
        }
        const first = list[0];
        const last = list[list.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !panelRef.current.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (
        prevActive &&
        prevActive !== document.body &&
        prevActive !== document.documentElement &&
        prevActive.isConnected
      ) {
        prevActive.focus?.();
      } else {
        fallbackFocusRef.current?.current?.focus?.();
      }
    };
  }, []);

  return panelRef;
}
