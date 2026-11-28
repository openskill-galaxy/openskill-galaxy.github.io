export type SkillLevel = "beginner" | "intermediate" | "advanced";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
}

export interface Module {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string; // category id
  level: SkillLevel;
  tags: string[];
  estimatedHours: number;
  lessonMinutes?: number;
  authors: string[];
  status: "stable" | "beta" | "draft";
  updatedAt: string; // ISO date
  repoUrl?: string;
  url?: string; // 模块站外链（如 https://openskill-galaxy.github.io/module-digital-logic/）
  topics: string[];
}

export interface LearningPathStage {
  name: string;
  months?: number;
  modules: string[];
}

export interface LearningPath {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: SkillLevel;
  modules: string[]; // module ids in order
  estimatedHours: number;
  lessonMinutes?: number;
  tags: string[];
  targetAudience?: string;
  estimatedMonths?: number;
  stages?: LearningPathStage[];
  outcomes?: string[];
  capstoneProjects?: string[];
}

export interface UpdateItem {
  id: string;
  date: string; // ISO date
  type: "release" | "news" | "event";
  title: string;
  description: string;
  url?: string;
}

export interface SearchResult {
  type: "module" | "path" | "category" | "career" | "capability" | "lesson" | "question";
  id: string;
  title: string;
  summary: string;
  url: string;
  moduleTitle?: string;
  activityTitle?: string;
  tags?: string[];
  topics?: string[];
}

export interface PlatformStats {
  moduleCount: number;
  totalCourses: number;
  totalLessons: number;
  totalKnowledgePoints: number;
  totalQuestions: number;
  totalExams: number;
  totalCases: number;
  totalRoutes: number;
  totalTags: number;
  totalGlossary: number;
  totalFaqs: number;
  totalSearchIndexEntries: number;
  lastUpdated: string;
}

export interface CareerPath {
  id: string;
  title: string;
  summary: string;
  requiredModules: string[];
  recommendedModules: string[];
  projectModules: string[];
  interviewModules: string[];
  portfolioAdvice: string;
}

export interface CapabilityDimension {
  id: string;
  name: string;
  description: string;
  beginnerModules: string[];
  intermediateModules: string[];
  advancedModules: string[];
  relatedCareers: string[];
  projectSuggestions: string[];
}

export interface ModuleDependency {
  module: string;
  dependsOn: string[];
  note?: string;
}
