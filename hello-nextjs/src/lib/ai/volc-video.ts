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

function asRecordOrFirst(v: unknown): Record<string, unknown> | null {
  const r = asRecord(v);
  if (r) return r;
  if (Array.isArray(v) && v.length > 0) return asRecord(v[0]);
  return null;
}

function getString(obj: Record<string, unknown> | null, key: string) {
  const v = obj?.[key];
  return typeof v === "string" ? v : undefined;
}

function getNumber(obj: Record<string, unknown> | null, key: string) {
  const v = obj?.[key];
  return typeof v === "number" ? v : undefined;
}

function getStatusString(data: Record<string, unknown> | null) {
  const raw = data?.status;
  if (typeof raw === "string") return raw;
  const obj = asRecord(raw);
  return getString(obj, "status") ?? getString(obj, "state") ?? "";
}

function normalizeVideoModel(model: string) {
  const trimmed = model.trim();
  const lowered = trimmed.toLowerCase();
  if (lowered === "doubao-seedance-1.0-pro-fast") {
    return "doubao-seedance-1-0-pro-fast-251015";
  }
  return trimmed;
}

export async function createVideoTask(input: {
  prompt: string;
  imageUrl: string;
  model?: string;
  duration?: number;
}): Promise<VolcVideoTask> {
  const apiKey = requiredEnv("VOLC_API_KEY");
  const model = normalizeVideoModel(
    input.model ?? process.env.VOLC_VIDEO_MODEL ?? "doubao-seedance-1-0-pro-fast-251015"
  );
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

  const status = getStatusString(data).toLowerCase();
  const output = asRecordOrFirst(data?.output);
  const result = asRecordOrFirst(data?.result);
  const dataField = asRecordOrFirst(data?.data);
  const content = asRecordOrFirst(data?.content);

  const url =
    getString(output, "url") ??
    getString(output, "video_url") ??
    getString(result, "url") ??
    getString(result, "video_url") ??
    getString(dataField, "url") ??
    getString(dataField, "video_url") ??
    getString(content, "url") ??
    getString(content, "file_url") ??
    getString(content, "download_url") ??
    getString(content, "video_url");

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

  if (
    url &&
    (status === "" ||
      status.includes("success") ||
      status.includes("succeed") ||
      status === "completed" ||
      status === "done")
  ) {
    return { status: "succeeded", url, duration };
  }

  return { status: "processing" };
}
