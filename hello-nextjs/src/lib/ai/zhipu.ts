import type { ZhipuScenesResponse } from "@/types/ai";

const endpoint =
  "https://open.bigmodel.cn/api/coding/paas/v4/chat/completions";

function requiredEnv(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

function extractJson(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Invalid model output");
  }
  return text.slice(start, end + 1);
}

export async function storyToScenes(input: {
  story: string;
  style: string;
  count?: number;
}): Promise<ZhipuScenesResponse> {
  const apiKey = requiredEnv("ZHIPU_API_KEY");
  const model = process.env.ZHIPU_MODEL ?? "glm-4.5-air";
  const count = Math.min(Math.max(input.count ?? 6, 1), 20);

  const system = [
    "你是专业分镜师。将用户故事拆解为分镜列表。",
    "输出必须是 JSON，不要包含任何解释文字。",
    'JSON 格式: {"scenes":[{"description":"..."}]}',
    `分镜数量: ${count}`,
    "每条 description 以画面可视化描述为主，避免抽象句。",
    `整体画面风格: ${input.style}`,
  ].join("\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: input.story },
      ],
      temperature: 0.6,
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Zhipu error: ${res.status} ${t}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  const jsonText = extractJson(content);
  const parsed = JSON.parse(jsonText) as ZhipuScenesResponse;

  if (!parsed?.scenes?.length) throw new Error("Empty scenes");
  return parsed;
}
