import { randomUUID } from "node:crypto";
import { getDb } from "./sqlite";
import type { Project, ProjectDetail, ProjectStage } from "./types";

export function createProject(input: {
  title: string;
  story: string;
  style: string;
}) {
  const db = getDb();
  const id = randomUUID();

  db.prepare(
    "INSERT INTO projects (id, title, story, style, stage) VALUES (?, ?, ?, ?, 'draft')"
  ).run(id, input.title, input.story, input.style);

  return getProjectById(id);
}

export function listProjects(input?: { limit?: number; offset?: number }) {
  const db = getDb();
  const limit = Math.min(Math.max(input?.limit ?? 20, 1), 100);
  const offset = Math.max(input?.offset ?? 0, 0);
  return db
    .prepare(
      "SELECT id, title, story, style, stage, created_at, updated_at FROM projects ORDER BY created_at DESC LIMIT ? OFFSET ?"
    )
    .all(limit, offset) as Project[];
}

export function getProjectById(id: string) {
  const db = getDb();
  const project = db
    .prepare(
      "SELECT id, title, story, style, stage, created_at, updated_at FROM projects WHERE id = ?"
    )
    .get(id) as Project | undefined;

  if (!project) return null;

  const scenes = db
    .prepare(
      "SELECT id, project_id, order_index, description, image_status, video_status, created_at FROM scenes WHERE project_id = ? ORDER BY order_index ASC"
    )
    .all(id) as Array<ProjectDetail["scenes"][number]>;

  const getLatestImage = db.prepare(
    "SELECT id, scene_id, url, width, height, version, created_at FROM images WHERE scene_id = ? ORDER BY version DESC LIMIT 1"
  );
  const getLatestVideo = db.prepare(
    "SELECT id, scene_id, url, duration, task_id, version, created_at FROM videos WHERE scene_id = ? ORDER BY version DESC LIMIT 1"
  );

  const scenesWithMedia = scenes.map((s) => ({
    ...s,
    image: (getLatestImage.get(s.id) as ProjectDetail["scenes"][number]["image"]) ??
      null,
    video: (getLatestVideo.get(s.id) as ProjectDetail["scenes"][number]["video"]) ??
      null,
  }));

  return { ...project, scenes: scenesWithMedia } satisfies ProjectDetail;
}

export function updateProject(
  id: string,
  input: Partial<Pick<Project, "title" | "story" | "style">>
) {
  const db = getDb();
  const current = getProjectById(id);
  if (!current) return null;

  const title = input.title ?? current.title;
  const story = input.story ?? current.story;
  const style = input.style ?? current.style;

  db.prepare(
    "UPDATE projects SET title = ?, story = ?, style = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(title, story, style, id);

  return getProjectById(id);
}

export function updateProjectStage(id: string, stage: ProjectStage) {
  const db = getDb();
  db.prepare(
    "UPDATE projects SET stage = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(stage, id);
}
