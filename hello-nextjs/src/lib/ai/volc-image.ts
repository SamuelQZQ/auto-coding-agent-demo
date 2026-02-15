import type { VolcImageResult } from "@/types/ai";

const endpoint = "https://ark.cn-beijing.volces.com/api/v3/images/generations";

function requiredEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

function normalizeImageModel(model: string) {
  const trimmed = model.trim();
  const lowered = trimmed.toLowerCase();
  if (
    lowered === "doubao-seedream3.0" ||
    lowered === "doubao-seedream-3.0" ||
    lowered === "doubao-seedream-3.0-t2i" ||
    lowered === "doubao-seedream-3-0-t2i"
  ) {
    return "doubao-seedream-3-0-t2i-250415";
  }
  return trimmed;
}

export async function generateImage(input: {
  prompt: string;
  model?: string;
}): Promise<VolcImageResult> {
  const apiKey = requiredEnv("VOLC_API_KEY");
  const model = normalizeImageModel(
    input.model ?? process.env.VOLC_IMAGE_MODEL ?? "Doubao-Seedream3.0"
  );

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt: input.prompt,
      size: "1920x1080",
      response_format: "url",
      watermark: false,
    }),
  });
      // size: "2048x2048", 

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Volc image error: ${res.status} ${t}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ url?: string }>;
  };
  const url = data.data?.[0]?.url;
  if (!url) throw new Error("Volc image empty url");
  return { url };
}
