"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ProjectDetail } from "@/lib/db/types";
import { cn } from "@/lib/utils";

type ActionState = { loading: boolean; error: string | null };
type ApiError = { error?: { message?: string } };

export function ProjectDetailClient(props: { project: ProjectDetail }) {
  const router = useRouter();
  const [action, setAction] = useState<ActionState>({ loading: false, error: null });
  const [pollError, setPollError] = useState<string | null>(null);

  const processingTasks = useMemo(
    () =>
      props.project.scenes
        .map((s) => ({ sceneId: s.id, taskId: s.video?.task_id }))
        .filter((x): x is { sceneId: string; taskId: string } => !!x.taskId),
    [props.project.scenes]
  );

  async function runPost(url: string, body: unknown) {
    setAction({ loading: true, error: null });
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as unknown as ApiError;
      if (!res.ok) throw new Error(data.error?.message ?? "请求失败");
      router.refresh();
    } catch (e) {
      setAction({ loading: false, error: e instanceof Error ? e.message : "未知错误" });
      return;
    }
    setAction({ loading: false, error: null });
  }

  const pollOnce = useCallback(async () => {
    setPollError(null);
    try {
      await Promise.all(
        processingTasks.map(async (t) => {
          const res = await fetch(
            `/api/generate/video/${encodeURIComponent(t.taskId)}?sceneId=${encodeURIComponent(
              t.sceneId
            )}`,
            { method: "GET" }
          );
          if (!res.ok) {
            const data = (await res.json()) as unknown as ApiError;
            throw new Error(data.error?.message ?? "轮询失败");
          }
        })
      );
      router.refresh();
    } catch (e) {
      setPollError(e instanceof Error ? e.message : "未知错误");
    }
  }, [processingTasks, router]);

  useEffect(() => {
    if (processingTasks.length === 0) return;
    const id = window.setInterval(() => {
      pollOnce();
    }, 5000);
    return () => window.clearInterval(id);
  }, [processingTasks.length, pollOnce]);

  const stage = props.project.stage;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        {stage === "draft" ? (
          <button
            onClick={() => runPost("/api/generate/scenes", { projectId: props.project.id })}
            disabled={action.loading}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium",
              action.loading
                ? "cursor-not-allowed bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            )}
          >
            {action.loading ? "生成中..." : "生成分镜"}
          </button>
        ) : null}

        {stage === "scenes" ? (
          <button
            onClick={() => runPost("/api/generate/images", { projectId: props.project.id })}
            disabled={action.loading}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium",
              action.loading
                ? "cursor-not-allowed bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            )}
          >
            {action.loading ? "生成中..." : "生成全部图片"}
          </button>
        ) : null}

        {stage === "images" ? (
          <button
            onClick={() => runPost("/api/generate/videos", { projectId: props.project.id })}
            disabled={action.loading}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium",
              action.loading
                ? "cursor-not-allowed bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            )}
          >
            {action.loading ? "创建中..." : "生成全部视频"}
          </button>
        ) : null}

        {stage === "videos" && processingTasks.length > 0 ? (
          <button
            onClick={() => pollOnce()}
            disabled={action.loading}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          >
            立即轮询
          </button>
        ) : null}
      </div>

      {action.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {action.error}
        </div>
      ) : null}

      {pollError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {pollError}
        </div>
      ) : null}
    </div>
  );
}
