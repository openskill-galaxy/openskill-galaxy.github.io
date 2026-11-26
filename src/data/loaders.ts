/// <reference types="vite/client" />

import { useEffect, useState } from "react";
import { sumMinutes } from "../utils/studyTime";
import type {
  Category,
  Module,
  LearningPath,
  UpdateItem,
  PlatformStats,
  CareerPath,
  CapabilityDimension,
  ModuleDependency,
} from "../types";

const BASE = import.meta.env.BASE_URL || "/";

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    throw new Error(`Failed to load ${path}: ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function loadModules(): Promise<Module[]> {
  return fetchJson<Module[]>("data/modules.json");
}

export async function loadCategories(): Promise<Category[]> {
  return fetchJson<Category[]>("data/categories.json");
}

export async function loadLearningPaths(): Promise<LearningPath[]> {
  return fetchJson<LearningPath[]>("data/learning-paths.json");
}

export async function loadUpdates(): Promise<UpdateItem[]> {
  return fetchJson<UpdateItem[]>("data/updates.json");
}

export interface PortalData {
  modules: Module[];
  categories: Category[];
  paths: LearningPath[];
  updates: UpdateItem[];
}

export interface GlobalSearchItem {
  type: "lesson" | "question";
  id: string;
  title: string;
  summary: string;
  slug: string;
  moduleSlug?: string;
  moduleTitle?: string;
  estimatedMinutes?: number;
  activityTitle?: string;
}

let allCache: Promise<PortalData> | null = null;
let globalIndexCache: Promise<GlobalSearchItem[]> | null = null;
let statsCache: Promise<PlatformStats | null> | null = null;
let careerPathsCache: Promise<CareerPath[]> | null = null;
let capabilityMapCache: Promise<CapabilityDimension[]> | null = null;
let moduleDepsCache: Promise<ModuleDependency[]> | null = null;

export function loadAll(): Promise<PortalData> {
  // 数据是静态 JSON，进程内缓存首个请求，避免每次路由切换重复拉取
  if (!allCache) {
    allCache = doLoadAll().catch((err) => {
      allCache = null;
      throw err;
    });
  }
  return allCache;
}

export function loadGlobalSearchIndex(): Promise<GlobalSearchItem[]> {
  if (!globalIndexCache) {
    globalIndexCache = fetchJson<GlobalSearchItem[]>("data/global-search-index.json").catch(
      (err) => {
        globalIndexCache = null;
        throw err;
      }
    );
  }
  return globalIndexCache;
}

export function loadPlatformStats(): Promise<PlatformStats | null> {
  if (!statsCache) {
    statsCache = fetchJson<PlatformStats>("data/platform-stats.json").catch(() => {
      statsCache = null;
      return null;
    });
  }
  return statsCache;
}

export function loadCareerPaths(): Promise<CareerPath[]> {
  if (!careerPathsCache) {
    careerPathsCache = fetchJson<CareerPath[]>("data/career-paths.json").catch(() => {
      careerPathsCache = null;
      return [];
    });
  }
  return careerPathsCache;
}

export function loadCapabilityMap(): Promise<CapabilityDimension[]> {
  if (!capabilityMapCache) {
    capabilityMapCache = fetchJson<CapabilityDimension[]>("data/capability-map.json").catch(() => {
      capabilityMapCache = null;
      return [];
    });
  }
  return capabilityMapCache;
}

export function loadModuleDependencies(): Promise<ModuleDependency[]> {
  if (!moduleDepsCache) {
    moduleDepsCache = fetchJson<ModuleDependency[]>("data/module-dependencies.json").catch(() => {
      moduleDepsCache = null;
      return [];
    });
  }
  return moduleDepsCache;
}

/**
 * 构建模块索引表，同时按 `id`（mod-*）和 `slug`（module-*）映射，
 * 以便统一解析不同 JSON 数据源中的模块引用。
 */
export function buildModuleResolver(modules: Module[]): Map<string, Module> {
  const byRef = new Map<string, Module>();
  for (const m of modules) {
    byRef.set(m.id, m);
    byRef.set(m.slug, m);
  }
  return byRef;
}

/**
 * 解析模块引用数组，按首次出现顺序去重并静默过滤无效/过时引用。
 */
export function resolveModules(refs: string[], byRef: Map<string, Module>): Module[] {
  const seen = new Set<string>();
  const resolved: Module[] = [];
  for (const ref of refs) {
    const mod = byRef.get(ref);
    if (mod && !seen.has(mod.id)) {
      seen.add(mod.id);
      resolved.push(mod);
    }
  }
  return resolved;
}

async function doLoadAll(): Promise<PortalData> {
  const [modules, categories, paths, updates] = await Promise.all([
    loadModules(),
    loadCategories(),
    loadLearningPaths(),
    loadUpdates(),
  ]);

  // Normalize the learning-path JSON so pages never crash:
  // - `modules` and `stages[].modules` entries may reference a module by id OR slug → canonical ids
  // - `tags` defaults to []
  // - `estimatedHours` falls back to the sum of referenced modules' hours
  const idByRef = new Map<string, string>();
  for (const m of modules) {
    idByRef.set(m.id, m.id);
    idByRef.set(m.slug, m.id);
  }
  const minutesById = new Map(modules.map((m) => [m.id, m.lessonMinutes]));
  const hoursById = new Map(modules.map((m) => [m.id, m.estimatedHours || 0]));
  const normalizedPaths = paths.map((p) => {
    const refs = [...p.modules, ...(p.stages ?? []).flatMap((stage) => stage.modules)];
    const ids = [...new Set(refs.map((ref) => idByRef.get(ref)).filter((id): id is string => Boolean(id)))];
    const stages = p.stages?.map((st) => ({
      ...st,
      modules: st.modules
        .map((ref) => idByRef.get(ref))
        .filter((id): id is string => Boolean(id)),
    }));
    return {
      ...p,
      slug: p.slug ?? p.id,
      modules: ids,
      stages,
      tags: p.tags ?? [],
      lessonMinutes: refs.every((ref) => idByRef.has(ref))
        ? sumMinutes(ids.map((id) => minutesById.get(id)))
        : undefined,
      estimatedHours:
        p.estimatedHours ??
        ids.reduce((sum, id) => sum + (hoursById.get(id) || 0), 0),
    };
  });

  return { modules, categories, paths: normalizedPaths, updates };
}

export function usePortalData(): { data: PortalData | null; error: string | null } {
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAll()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(String(e));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, error };
}
