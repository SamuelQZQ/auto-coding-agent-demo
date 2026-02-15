import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: { message: "未找到可导出的视频，请先合成" } },
      { status: 404 }
    );
  }

  const stat = fs.statSync(filePath);
  if (stat.size === 0) {
    return NextResponse.json(
      { error: { message: "未找到可导出的视频，请先合成" } },
      { status: 404 }
    );
  }

  const range = req.headers.get("range");
  const baseHeaders: Record<string, string> = {
    "Content-Type": "video/mp4",
    "Content-Disposition": `attachment; filename="${projectId}.mp4"`,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
  };

  if (!range) {
    const stream = fs.createReadStream(filePath);
    return new Response(Readable.toWeb(stream) as never, {
      headers: { ...baseHeaders, "Content-Length": String(stat.size) },
    });
  }

  const m = /^bytes=(\d+)-(\d+)?$/i.exec(range.trim());
  if (!m) {
    return new Response(null, { status: 416, headers: baseHeaders });
  }

  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : stat.size - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= stat.size) {
    return new Response(null, {
      status: 416,
      headers: { ...baseHeaders, "Content-Range": `bytes */${stat.size}` },
    });
  }

  const stream = fs.createReadStream(filePath, { start, end });
  return new Response(Readable.toWeb(stream) as never, {
    status: 206,
    headers: {
      ...baseHeaders,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
    },
  });
}
