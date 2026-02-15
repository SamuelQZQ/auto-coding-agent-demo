import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextResponse } from "next/server";
import { getProjectById } from "@/lib/db/projects";
import { runFfmpeg } from "@/lib/media/ffmpeg";
import { saveRemoteVideoToPublic } from "@/lib/media/local-video";

export const runtime = "nodejs";

function ensureDir(dirPath: string) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function publicDir() {
  return path.join(process.cwd(), "public");
}

function resolveLocalVideoPath(input: {
  sceneId: string;
  taskId: string | null | undefined;
  url: string;
}) {
  const u = input.url.trim();
  if (u.startsWith("/")) {
    return { filePath: path.join(publicDir(), u), publicUrl: u, remoteUrl: null as string | null };
  }
  return { filePath: null as string | null, publicUrl: null as string | null, remoteUrl: u };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { projectId?: string };
    const projectId = (body.projectId ?? "").trim();
    if (!projectId) {
      return NextResponse.json(
        { error: { message: "projectId 不能为空" } },
        { status: 400 }
      );
    }

    const project = getProjectById(projectId);
    if (!project) {
      return NextResponse.json({ error: { message: "Not found" } }, { status: 404 });
    }

    const completed = project.scenes
      .map((s) => ({
        sceneId: s.id,
        url: s.video?.url ?? "",
        taskId: s.video?.task_id,
        ok: s.video_status === "completed" && (s.video?.url ?? "").trim().length > 0,
      }))
      .filter((x) => x.ok);

    if (completed.length === 0) {
      return NextResponse.json(
        { error: { message: "没有可合成的视频（需要 video_status=completed 且有 url）" } },
        { status: 400 }
      );
    }

    const localPaths: string[] = [];
    let skipped = project.scenes.length - completed.length;

    for (const v of completed) {
      const resolved = resolveLocalVideoPath(v);
      if (resolved.filePath) {
        if (fs.existsSync(resolved.filePath) && fs.statSync(resolved.filePath).size > 0) {
          localPaths.push(resolved.filePath);
          continue;
        }
        skipped++;
        continue;
      }

      const taskId = (v.taskId ?? "remote").trim() || "remote";
      const saved = await saveRemoteVideoToPublic({
        sceneId: v.sceneId,
        taskId,
        remoteUrl: v.url,
      });
      if (fs.existsSync(saved.filePath) && fs.statSync(saved.filePath).size > 0) {
        localPaths.push(saved.filePath);
      } else {
        skipped++;
      }
    }

    if (localPaths.length === 0) {
      return NextResponse.json(
        { error: { message: "没有可合成的本地视频文件" } },
        { status: 400 }
      );
    }

    const exportDir = path.join(publicDir(), "generated", "exports");
    ensureDir(exportDir);
    const outFileName = `${projectId}.mp4`;
    const outFilePath = path.join(exportDir, outFileName);
    const outTmpPath = path.join(exportDir, `${projectId}.tmp.mp4`);
    const outPublicUrl = `/generated/exports/${outFileName}`;

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hello-nextjs-"));
    const listFile = path.join(tmpDir, "concat.txt");
    const listContent = localPaths.map((p) => `file '${p.replaceAll("'", "\\'")}'`).join("\n");
    fs.writeFileSync(listFile, listContent, "utf8");

    if (fs.existsSync(outTmpPath)) fs.unlinkSync(outTmpPath);

    try {
      await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outTmpPath]);
    } catch {
      await runFfmpeg([
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        listFile,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "veryfast",
        "-crf",
        "20",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-movflags",
        "+faststart",
        outTmpPath,
      ]);
    }

    if (fs.existsSync(outFilePath)) fs.unlinkSync(outFilePath);
    fs.renameSync(outTmpPath, outFilePath);

    return NextResponse.json({
      ok: true,
      url: outPublicUrl,
      used: localPaths.length,
      skipped,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
