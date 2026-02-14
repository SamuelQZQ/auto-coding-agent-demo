import { randomUUID } from "node:crypto";
import { getDb } from "./sqlite";
import type { Scene, SceneStatus } from "./types";

export function replaceScenes(
  projectId: string,
  scenes: Array<{ order_index: number; description: string }>
) {
  const db = getDb();
  const del = db.prepare("DELETE FROM scenes WHERE project_id = ?");
  const ins = db.prepare(
    "INSERT INTO scenes (id, project_id, order_index, description, image_status, video_status) VALUES (?, ?, ?, ?, 'pending', 'pending')"
  );

  const tx = db.transaction(() => {
    del.run(projectId);
    for (const s of scenes) {
      ins.run(randomUUID(), projectId, s.order_index, s.description);
    }
  });

  tx();
  return listScenesByProjectId(projectId);
}

export function listScenesByProjectId(projectId: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT id, project_id, order_index, description, image_status, video_status, created_at FROM scenes WHERE project_id = ? ORDER BY order_index ASC"
    )
    .all(projectId) as Scene[];
}

export function setSceneImageStatus(sceneId: string, status: SceneStatus) {
  const db = getDb();
  db.prepare("UPDATE scenes SET image_status = ? WHERE id = ?").run(
    status,
    sceneId
  );
}

export function setSceneVideoStatus(sceneId: string, status: SceneStatus) {
  const db = getDb();
  db.prepare("UPDATE scenes SET video_status = ? WHERE id = ?").run(
    status,
    sceneId
  );
}

export function updateSceneDescription(sceneId: string, description: string) {
  const db = getDb();
  db.prepare("UPDATE scenes SET description = ? WHERE id = ?").run(
    description,
    sceneId
  );
}

export function getSceneById(sceneId: string) {
  const db = getDb();
  return db
    .prepare(
      "SELECT id, project_id, order_index, description, image_status, video_status, created_at FROM scenes WHERE id = ?"
    )
    .get(sceneId) as Scene | undefined;
}
