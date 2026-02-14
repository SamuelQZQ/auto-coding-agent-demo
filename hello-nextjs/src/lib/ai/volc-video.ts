import type { VolcVideoStatus, VolcVideoTask } from "@/types/ai";

const createEndpoint =
  "https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks";
const statusEndpoint =
  "https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks";

function requiredEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  if (!v || typeof v !== "object") return null;
  return v as Record<string, unknown>;
}

function getString(obj: Record<string, unknown> | null, key: string) {
  const v = obj?.[key];
  return typeof v === "string" ? v : undefined;
}

function getNumber(obj: Record<string, unknown> | null, key: string) {
  const v = obj?.[key];
  return typeof v === "number" ? v : undefined;
}

export async function createVideoTask(input: {
  prompt: string;
  imageUrl: string;
  model?: string;
  duration?: number;
}): Promise<VolcVideoTask> {
  const apiKey = requiredEnv("VOLC_API_KEY");
  const model =
    input.model ?? process.env.VOLC_VIDEO_MODEL ?? "Doubao-Seedance-1.0-pro-fast";
  const duration = input.duration ?? 5;

  const res = await fetch(createEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      content: [
        { type: "text", text: input.prompt },
        { type: "image_url", image_url: { url: input.imageUrl } },
      ],
      generate_audio: true,
      ratio: "adaptive",
      duration,
      watermark: false,
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Volc video create error: ${res.status} ${t}`);
  }

  const data = (await res.json()) as { id?: string; task_id?: string };
  const taskId = data.task_id ?? data.id;
  if (!taskId) throw new Error("Volc video missing task id");
  return { taskId };
}

export async function getVideoTaskStatus(taskId: string): Promise<VolcVideoStatus> {
  const apiKey = requiredEnv("VOLC_API_KEY");
  const res = await fetch(`${statusEndpoint}/${encodeURIComponent(taskId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Volc video status error: ${res.status} ${t}`);
  }

  const raw = (await res.json()) as unknown;
  const data = asRecord(raw);

  const status = (getString(data, "status") ?? "").toLowerCase();
  const output = asRecord(data?.output);
  const result = asRecord(data?.result);
  const dataField = asRecord(data?.data);

  const url =
    getString(output, "url") ??
    getString(output, "video_url") ??
    getString(result, "url") ??
    getString(result, "video_url") ??
    getString(dataField, "url") ??
    getString(dataField, "video_url");

  const duration =
    getNumber(output, "duration") ??
    getNumber(result, "duration") ??
    getNumber(dataField, "duration");

  if (status.includes("fail") || status === "failed") {
    const errorField = data?.error;
    const error =
      typeof errorField === "string"
        ? errorField
        : getString(asRecord(errorField), "message");
    return { status: "failed", error };
  }

  if (url && (status.includes("success") || status.includes("succeed") || status === "completed")) {
    return { status: "succeeded", url, duration };
  }

  return { status: "processing" };
}
