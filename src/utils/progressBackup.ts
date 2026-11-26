import { validateBackupRecord } from "./progressData";

function isProgressKey(key: string): boolean {
  return key === "theme" || key.startsWith("openskill-") || key.startsWith("osg:") || key.startsWith("osg-mt:");
}

export function collectProgressBackup(): Record<string, string> {
  const backup: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !isProgressKey(key)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) backup[key] = value;
  }
  return backup;
}

export function restoreProgressBackup(data: unknown): number {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("无效的备份文件格式，请选择包含学习记录的 JSON 对象");
  }

  const changes: { key: string; value: string; previous: string | null }[] = [];
  let count = 0;
  for (const [key, value] of Object.entries(data)) {
    if (!isProgressKey(key)) continue;
    if (typeof value !== "string") throw new Error(`备份记录格式无效（${key}）`);
    validateBackupRecord(key, value);
    const previous = localStorage.getItem(key);
    if (previous !== value) changes.push({ key, value, previous });
    count++;
  }
  if (!count) throw new Error("文件中没有可恢复的学习记录或设置");

  // Apply smaller replacements first so that shrinking an old record frees space for the rest.
  const growth = (item: typeof changes[number]) => item.value.length - (item.previous?.length ?? 0);
  changes.sort((a, b) => growth(a) - growth(b));
  let written = 0;
  try {
    for (const { key, value } of changes) {
      localStorage.setItem(key, value);
      written++;
    }
  } catch (error) {
    for (let i = written - 1; i >= 0; i--) {
      const { key, previous } = changes[i];
      if (previous === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous);
    }
    throw error;
  }
  return count;
}
