import type { VolcImageResult } from "@/types/ai";

const endpoint = "https://ark.cn-beijing.volces.com/api/v3/images/generations";

function requiredEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

export async function generateImage(input: {
  prompt: string;
  model?: string;
}): Promise<VolcImageResult> {
  const apiKey = requiredEnv("VOLC_API_KEY");
  const model =
    input.model ?? process.env.VOLC_IMAGE_MODEL ?? "Doubao-Seedream3.0";

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt: input.prompt,
      size: "2K",
      response_format: "url",
      watermark: false,
    }),
  });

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
