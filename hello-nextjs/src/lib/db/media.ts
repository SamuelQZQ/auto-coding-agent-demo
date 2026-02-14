import { randomUUID } from "node:crypto";
import { getDb } from "./sqlite";
import type { Image, Video } from "./types";
import { setSceneImageStatus, setSceneVideoStatus } from "./scenes";

export function createImage(input: {
  sceneId: string;
  url: string;
  width?: number | null;
  height?: number | null;
}) {
  const db = getDb();
  const versionRow = db
    .prepare("SELECT COALESCE(MAX(version), 0) AS v FROM images WHERE scene_id = ?")
    .get(input.sceneId) as { v: number };
  const version = (versionRow?.v ?? 0) + 1;

  const id = randomUUID();
  db.prepare(
    "INSERT INTO images (id, scene_id, url, width, height, version) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    input.sceneId,
    input.url,
    input.width ?? null,
    input.height ?? null,
    version
  );

  setSceneImageStatus(input.sceneId, "completed");
  return getLatestImageBySceneId(input.sceneId);
}

export function getLatestImageBySceneId(sceneId: string) {
  const db = getDb();
  return (
    (db
      .prepare(
        "SELECT id, scene_id, url, width, height, version, created_at FROM images WHERE scene_id = ? ORDER BY version DESC LIMIT 1"
      )
      .get(sceneId) as Image | undefined) ?? null
  );
}

export function createVideoTask(input: { sceneId: string; taskId: string }) {
  const db = getDb();
  const versionRow = db
    .prepare("SELECT COALESCE(MAX(version), 0) AS v FROM videos WHERE scene_id = ?")
    .get(input.sceneId) as { v: number };
  const version = (versionRow?.v ?? 0) + 1;

  const id = randomUUID();
  db.prepare(
    "INSERT INTO videos (id, scene_id, url, duration, task_id, version) VALUES (?, ?, '', NULL, ?, ?)"
  ).run(id, input.sceneId, input.taskId, version);

  setSceneVideoStatus(input.sceneId, "processing");
  return getLatestVideoBySceneId(input.sceneId);
}

export function completeVideo(input: {
  sceneId: string;
  taskId: string;
  url: string;
  duration?: number | null;
}) {
  const db = getDb();
  db.prepare(
    "UPDATE videos SET url = ?, duration = ?, task_id = ? WHERE scene_id = ? AND task_id = ?"
  ).run(input.url, input.duration ?? null, input.taskId, input.sceneId, input.taskId);

  setSceneVideoStatus(input.sceneId, "completed");
  return getLatestVideoBySceneId(input.sceneId);
}

export function failVideo(sceneId: string) {
  setSceneVideoStatus(sceneId, "failed");
}

export function getLatestVideoBySceneId(sceneId: string) {
  const db = getDb();
  return (
    (db
      .prepare(
        "SELECT id, scene_id, url, duration, task_id, version, created_at FROM videos WHERE scene_id = ? ORDER BY version DESC LIMIT 1"
      )
      .get(sceneId) as Video | undefined) ?? null
  );
}

export function listProcessingVideosByProjectId(projectId: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT v.id, v.scene_id, v.url, v.duration, v.task_id, v.version, v.created_at FROM videos v JOIN scenes s ON s.id = v.scene_id WHERE s.project_id = ? AND s.video_status = 'processing' ORDER BY s.order_index ASC"
    )
    .all(projectId) as Video[];
}
