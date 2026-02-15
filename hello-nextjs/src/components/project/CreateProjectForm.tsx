"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

type CreateProjectResponse =
  | { project: { id: string } }
  | { error: { message?: string } };

const styles = [
  { id: "anime", name: "动漫风格", desc: "日本动漫风格" },
  {
    id: "xianxia",
    name: "古风仙侠",
    desc: "古风仙侠风格，类似《凡人修仙传》动画，细节丰富，光影细腻",
  },
  { id: "realistic", name: "写实风格", desc: "真实照片质感" },
  {
    id: "modern_city",
    name: "现代都市",
    desc: "现代都市风格，逼真，漂亮似刘亦菲，帅气如胡歌",
  },
  { id: "watercolor", name: "水彩风格", desc: "水彩画效果" },
  { id: "oil_painting", name: "油画风格", desc: "古典油画质感" },
  { id: "3d", name: "3D渲染", desc: "三维渲染风格" },
  { id: "sketch", name: "素描风格", desc: "铅笔素描效果" },
  { id: "cyberpunk", name: "赛博朋克", desc: "科幻霓虹风格" },
];

export function CreateProjectForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [style, setStyle] = useState(styles[0]?.desc ?? "日本动漫风格");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => story.trim().length > 0 && !isSubmitting, [story, isSubmitting]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "未命名项目",
          story: story.trim(),
          style,
        }),
      });
      const data = (await res.json()) as unknown as CreateProjectResponse;
      if (!res.ok) {
        if ("error" in data) throw new Error(data.error.message ?? "创建失败");
        throw new Error("创建失败");
      }
      const id = "project" in data ? data.project.id : undefined;
      if (!id) throw new Error("创建失败");
      router.push(`/projects/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "未知错误");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">标题（可选）</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950"
          placeholder="例如：春日旅行"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">故事</label>
        <textarea
          value={story}
          onChange={(e) => setStory(e.target.value)}
          className="min-h-[160px] resize-y rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950"
          placeholder="输入一段故事，用于拆解分镜..."
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">画面风格</label>
        <div className="grid gap-3 sm:grid-cols-2">
          {styles.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStyle(s.desc)}
              className={cn(
                "rounded-lg border p-3 text-left transition-colors",
                style === s.desc
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900"
                  : "border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
              )}
            >
              <div className="text-sm font-medium">{s.name}</div>
              <div
                className={cn(
                  "mt-1 text-xs",
                  style === s.desc
                    ? "text-white/80 dark:text-zinc-700"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
              >
                {s.desc}
              </div>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={!canSubmit}
        className={cn(
          "h-11 rounded-lg px-4 text-sm font-medium",
          canSubmit
            ? "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            : "cursor-not-allowed bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
        )}
      >
        {isSubmitting ? "创建中..." : "创建项目"}
      </button>
    </form>
  );
}
