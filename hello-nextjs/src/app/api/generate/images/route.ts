import { NextResponse } from "next/server";
import { getProjectById, updateProjectStage } from "@/lib/db/projects";
import { createImage } from "@/lib/db/media";
import { setSceneImageStatus } from "@/lib/db/scenes";
import { generateImage } from "@/lib/ai/volc-image";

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

  updateProjectStage(projectId, "images");

  const results: Array<{
    sceneId: string;
    ok: boolean;
    url?: string;
    error?: string;
  }> = [];

  const targetScenes = sceneId
    ? project.scenes.filter((s) => s.id === sceneId)
    : project.scenes;

  if (sceneId && targetScenes.length === 0) {
    return NextResponse.json({ error: { message: "sceneId 不存在" } }, { status: 404 });
  }

  for (const scene of targetScenes) {
    try {
      setSceneImageStatus(scene.id, "processing");
      const prompt = `画面风格: ${project.style}\n分镜: ${scene.description}`;
      const img = await generateImage({ prompt });
      const saved = createImage({ sceneId: scene.id, url: img.url });
      results.push({ sceneId: scene.id, ok: true, url: saved?.url ?? img.url });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      setSceneImageStatus(scene.id, "failed");
      results.push({ sceneId: scene.id, ok: false, error: message });
    }
  }

  return NextResponse.json({ results });
}
