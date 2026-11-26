import type { GlobalSearchItem } from "../data/loaders";
import type { Module } from "../types";
import { parseProgressData } from "./progressData";

interface LessonProgress {
  status: "not-started" | "in-progress" | "completed";
  updatedAt?: string;
}
interface LessonVisit {
  lessonId: string;
  visitedAt: string;
}
interface ModuleHistory {
  module: Module;
  progress: Record<string, LessonProgress>;
  visit: LessonVisit | null;
}
export interface ResumeItem {
  module: Module;
  lesson: GlobalSearchItem;
  completed: number;
  total: number;
  action: "继续阅读" | "学习下一课" | "复习课时";
  lastActive: number;
}

function parseSaved<T>(kind: string, raw: string | null): T | null {
  if (raw === null) return null;
  try {
    return parseProgressData(kind, raw) as T;
  } catch {
    return null;
  }
}

export function readModuleHistories(modules: Module[]): ModuleHistory[] {
  const histories: ModuleHistory[] = [];
  try {
    const legacy = parseSaved<ModuleHistory["progress"]>("progress", localStorage.getItem("osg-mt:progress"));
    for (const module of modules) {
      const prefix = `osg:${module.slug}:`;
      const raw = localStorage.getItem(prefix + "progress");
      // Match the module's migration and reset rules. The lesson catalog resolves old shared IDs.
      const progress = raw === null && !localStorage.getItem(prefix + "skip-legacy")
        ? legacy : parseSaved<ModuleHistory["progress"]>("progress", raw);
      const visit = parseSaved<LessonVisit>("last-lesson", localStorage.getItem(prefix + "last-lesson"));
      if (visit || (progress && Object.values(progress).some((entry) => entry.status !== "not-started"))) {
        histories.push({ module, progress: progress ?? {}, visit });
      }
    }
  } catch {
    // Browser storage can be disabled. The public catalog stays usable.
  }
  return histories;
}

export function resolveResumeItems(histories: ModuleHistory[], index: GlobalSearchItem[]): ResumeItem[] {
  const items: ResumeItem[] = [];
  const lessonsByModule = new Map<string, GlobalSearchItem[]>();
  for (const lesson of index) {
    if (lesson.type !== "lesson" || !lesson.moduleSlug) continue;
    const lessons = lessonsByModule.get(lesson.moduleSlug) ?? [];
    lessons.push(lesson);
    lessonsByModule.set(lesson.moduleSlug, lessons);
  }

  for (const { module, progress, visit } of histories) {
    const lessons = lessonsByModule.get(module.slug) ?? [];
    const visited = lessons.find((lesson) => lesson.id === visit?.lessonId);
    const touched = lessons.filter(({ id }) =>
      progress[id]?.status === "completed" || progress[id]?.status === "in-progress"
    );
    if (!visited && touched.length === 0) continue;

    const activityTime = (lesson: GlobalSearchItem) => Math.max(
      Date.parse(progress[lesson.id]?.updatedAt ?? "") || 0,
      visit?.lessonId === lesson.id ? Date.parse(visit.visitedAt) : 0
    );
    const recent = [...new Set([...touched, ...(visited ? [visited] : [])])]
      .sort((a, b) => activityTime(b) - activityTime(a));
    const unfinished = recent.find(({ id }) => progress[id]?.status !== "completed");
    const completed = touched.filter(({ id }) => progress[id].status === "completed").length;
    const lastIndex = lessons.indexOf(recent[0]);
    const next = [...lessons.slice(lastIndex + 1), ...lessons.slice(0, lastIndex + 1)]
      .find(({ id }) => progress[id]?.status !== "completed");
    items.push({
      module, lesson: unfinished ?? next ?? recent[0], total: lessons.length, completed,
      action: unfinished ? "继续阅读" : next ? "学习下一课" : "复习课时",
      lastActive: activityTime(recent[0]),
    });
  }
  return items.sort((a, b) => b.lastActive - a.lastActive);
}
