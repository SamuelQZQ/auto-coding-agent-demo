import fs from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";

function truthyEnv(name: string) {
  const v = (process.env[name] ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

function ensureDir(dirPath: string) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function publicBaseDir() {
  return path.join(process.cwd(), "public");
}

export function shouldSaveVideosLocally() {
  return truthyEnv("SAVE_VIDEOS_LOCAL") || truthyEnv("SAVE_MEDIA_LOCAL");
}

export async function saveRemoteVideoToPublic(input: {
  sceneId: string;
  taskId: string;
  remoteUrl: string;
}) {
  const fileName = `${input.sceneId}-${input.taskId}.mp4`;
  const dir = path.join(publicBaseDir(), "generated", "videos");
  ensureDir(dir);

  const filePath = path.join(dir, fileName);
  const publicUrl = `/generated/videos/${fileName}`;

  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) {
    return { filePath, publicUrl };
  }

  const res = await fetch(input.remoteUrl, { method: "GET" });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`下载视频失败: ${res.status} ${t}`);
  }
  if (!res.body) throw new Error("下载视频失败: 空响应");

  const stream = Readable.fromWeb(res.body as never);
  await pipeline(stream, fs.createWriteStream(filePath));
  return { filePath, publicUrl };
}

