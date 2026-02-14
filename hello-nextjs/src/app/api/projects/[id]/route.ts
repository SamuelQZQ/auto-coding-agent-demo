import { NextResponse } from "next/server";
import { getProjectById, updateProject } from "@/lib/db/projects";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const project = getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: { message: "Not found" } }, { status: 404 });
  }
  return NextResponse.json({ project });
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = (await req.json()) as {
      title?: string;
      story?: string;
      style?: string;
    };
    const project = updateProject(id, {
      title: body.title?.trim() || undefined,
      story: body.story?.trim() || undefined,
      style: body.style?.trim() || undefined,
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Not found" } },
        { status: 404 }
      );
    }
    return NextResponse.json({ project });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}

