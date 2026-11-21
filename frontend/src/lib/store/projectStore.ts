"use client";

import { CreativeProject, generateCreativeProduction } from "@/lib/agent/creativeDirector";
export type { CreativeProject };

const STORAGE_KEY_CURRENT = "lavenora_current_project";
const STORAGE_KEY_ALL = "lavenora_all_projects";

// Default pre-seeded masterpiece projects
export const DEFAULT_PROJECTS: CreativeProject[] = [
  generateCreativeProduction("Create a cinematic 3D cartoon about a small boy who discovers a friendly magical dragon in a forest with Telugu dialogues").projectData,
  generateCreativeProduction("Write a high-concept sci-fi short film script about a memory curator discovering an illegal timeline in Telugu").projectData,
  generateCreativeProduction("Design a consistent character: An 18-year-old fearless village inventor with brass goggles and traditional attire").projectData,
];

export function getCurrentProject(): CreativeProject {
  if (typeof window === "undefined") {
    return DEFAULT_PROJECTS[0];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CURRENT);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Failed to parse current project from localStorage", e);
  }

  const initial = DEFAULT_PROJECTS[0];
  setCurrentProject(initial);
  return initial;
}

export function setCurrentProject(project: CreativeProject): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(project));
    // Also ensure it is in all projects
    saveProject(project);
    window.dispatchEvent(new CustomEvent("lavenora_project_updated", { detail: project }));
  } catch (e) {
    console.error("Failed to save current project", e);
  }
}

export function getAllProjects(): CreativeProject[] {
  if (typeof window === "undefined") {
    return DEFAULT_PROJECTS;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_ALL);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    }
  } catch (e) {
    console.error("Failed to parse projects list", e);
  }

  // Save default projects into storage
  try {
    localStorage.setItem(STORAGE_KEY_ALL, JSON.stringify(DEFAULT_PROJECTS));
  } catch (e) {}
  return DEFAULT_PROJECTS;
}

export function saveProject(project: CreativeProject): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getAllProjects();
    const index = existing.findIndex((p) => p.id === project.id || p.title === project.title);
    let updated: CreativeProject[];
    if (index >= 0) {
      updated = [...existing];
      updated[index] = project;
    } else {
      updated = [project, ...existing];
    }
    localStorage.setItem(STORAGE_KEY_ALL, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to update projects list", e);
  }
}

export function createProjectFromPrompt(prompt: string, forcedType?: string): CreativeProject {
  let query = prompt;
  if (forcedType === "character" && !query.toLowerCase().includes("character")) {
    query = `Design character: ${prompt}`;
  } else if (forcedType === "story" && !query.toLowerCase().includes("script")) {
    query = `Write screenplay script: ${prompt}`;
  } else if (forcedType === "video" && !query.toLowerCase().includes("video") && !query.toLowerCase().includes("cartoon")) {
    query = `Create 3D cartoon video production: ${prompt}`;
  }

  const { projectData } = generateCreativeProduction(query);
  
  if (
    forcedType === "video" ||
    forcedType === "story" ||
    forcedType === "character" ||
    forcedType === "director"
  ) {
    projectData.type = forcedType;
  }

  // Customize title if user prompt has unique words
  if (prompt.trim().length > 5) {
    const words = prompt.trim().split(/\s+/).slice(0, 5).join(" ");
    if (forcedType === "video" || projectData.type === "video") {
      projectData.title = `సృష్టి: ${words}`;
    }
  }

  setCurrentProject(projectData);
  return projectData;
}
