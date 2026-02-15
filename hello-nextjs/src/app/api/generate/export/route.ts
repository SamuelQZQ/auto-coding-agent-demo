import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function publicDir() {
  return path.join(process.cwd(), "public");
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const projectId = (url.searchParams.get("projectId") ?? "").trim();
  if (!projectId) {
    return NextResponse.json(
      { error: { message: "projectId 不能为空" } },
      { status: 400 }
    );
  }

  const filePath = path.join(publicDir(), "generated", "exports", `${projectId}.mp4`);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    return NextResponse.json(
      { error: { message: "未找到可导出的视频，请先合成" } },
      { status: 404 }
    );
  }

  const stream = fs.createReadStream(filePath);
  return new Response(Readable.toWeb(stream) as never, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="${projectId}.mp4"`,
    },
  });
}

