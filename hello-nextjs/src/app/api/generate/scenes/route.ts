import { NextResponse } from "next/server";
import { getProjectById, updateProjectStage } from "@/lib/db/projects";
import { replaceScenes } from "@/lib/db/scenes";
import { storyToScenes } from "@/lib/ai/zhipu";

export const runtime = "nodejs";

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
      return NextResponse.json(
        { error: { message: "Not found" } },
        { status: 404 }
      );
    }

    const result = await storyToScenes({
      story: project.story,
      style: project.style,
      count: 6,
    });

    const scenes = replaceScenes(
      projectId,
      result.scenes.map((s, idx) => ({
        order_index: idx + 1,
        description: s.description,
      }))
    );

    updateProjectStage(projectId, "scenes");
    return NextResponse.json({ scenes });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

