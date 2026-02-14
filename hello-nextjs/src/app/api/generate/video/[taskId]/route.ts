import { NextResponse } from "next/server";
import { getVideoTaskStatus } from "@/lib/ai/volc-video";
import { completeVideo, failVideo } from "@/lib/db/media";
import { getSceneById } from "@/lib/db/scenes";
import { getProjectById, updateProjectStage } from "@/lib/db/projects";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await ctx.params;
    const url = new URL(req.url);
    const sceneId = (url.searchParams.get("sceneId") ?? "").trim();
    if (!sceneId) {
      return NextResponse.json(
        { error: { message: "sceneId 不能为空" } },
        { status: 400 }
      );
    }

    const status = await getVideoTaskStatus(taskId);
    if (status.status === "failed") {
      failVideo(sceneId);
      return NextResponse.json({ status });
    }

    if (status.status === "succeeded") {
      completeVideo({
        sceneId,
        taskId,
        url: status.url,
        duration: status.duration,
      });

      const scene = getSceneById(sceneId);
      if (scene) {
        const project = getProjectById(scene.project_id);
        if (project) {
          const allDone = project.scenes.every((s) => s.video_status === "completed");
          if (allDone) updateProjectStage(project.id, "completed");
        }
      }
      return NextResponse.json({ status });
    }

    return NextResponse.json({ status });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

