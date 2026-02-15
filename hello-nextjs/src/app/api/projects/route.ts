import { NextResponse } from "next/server";
import { createProject, listProjects } from "@/lib/db/projects";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const limit = url.searchParams.get("limit");
  const offset = url.searchParams.get("offset");
  const projects = listProjects({
    limit: limit ? Number(limit) : undefined,
    offset: offset ? Number(offset) : undefined,
  });
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      story?: string;
      style?: string;
    };
    const title = (body.title ?? "").trim() || "未命名项目";
    const story = (body.story ?? "").trim();
    const style = (body.style ?? "").trim() || "日本动漫风格";

    if (!story) {
      return NextResponse.json(
        { error: { message: "story 不能为空" } },
        { status: 400 }
      );
    }

    const project = createProject({ title, story, style });
    return NextResponse.json({ project }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
