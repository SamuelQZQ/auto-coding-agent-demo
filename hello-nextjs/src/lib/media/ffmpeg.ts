import { spawn } from "node:child_process";

export async function runFfmpeg(args: string[]) {
  return await new Promise<void>((resolve, reject) => {
    const p = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    p.stderr.setEncoding("utf8");
    p.stderr.on("data", (c) => {
      stderr += c;
    });

    p.on("error", (e) => {
      reject(new Error(`ffmpeg 启动失败: ${e instanceof Error ? e.message : String(e)}`));
    });
    p.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 失败(code=${code ?? -1}): ${stderr.trim()}`));
    });
  });
}

