import { NextResponse } from "next/server";
import { getProjectById, updateProjectStage } from "@/lib/db/projects";
import { createVideoTask as saveVideoTask } from "@/lib/db/media";
import { createVideoTask } from "@/lib/ai/volc-video";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json()) as { projectId?: string; sceneId?: string };
  const projectId = (body.projectId ?? "").trim();
  const sceneId = (body.sceneId ?? "").trim();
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

  updateProjectStage(projectId, "videos");

  const results: Array<{
    sceneId: string;
    ok: boolean;
    taskId?: string;
    error?: string;
  }> = [];

  const targetScenes = sceneId
    ? project.scenes.filter((s) => s.id === sceneId)
    : project.scenes;

  if (sceneId && targetScenes.length === 0) {
    return NextResponse.json({ error: { message: "sceneId 不存在" } }, { status: 404 });
  }

  for (const scene of targetScenes) {
    const imageUrl = scene.image?.url;
    if (!imageUrl) {
      results.push({
        sceneId: scene.id,
        ok: false,
        error: "缺少图片，无法生成视频",
      });
      continue;
    }

    if (scene.video_status === "processing" && scene.video?.task_id) {
      results.push({ sceneId: scene.id, ok: true, taskId: scene.video.task_id });
      continue;
    }

    try {
      const prompt = `画面风格: ${project.style}\n动作与镜头: ${scene.description}`;
      const task = await createVideoTask({ prompt, imageUrl });
      saveVideoTask({ sceneId: scene.id, taskId: task.taskId });
      results.push({ sceneId: scene.id, ok: true, taskId: task.taskId });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      results.push({ sceneId: scene.id, ok: false, error: message });
    }
  }

  return NextResponse.json({ results });
}
