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
  const [mergedUrl, setMergedUrl] = useState<string | null>(null);

  const processingTasks = useMemo(
    () =>
      props.project.scenes
        .map((s) =>
          s.video_status === "processing" ? { sceneId: s.id, taskId: s.video?.task_id } : null
        )
        .filter((x): x is { sceneId: string; taskId: string | undefined } => !!x)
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

  async function runPostWithJson<T>(url: string, body: unknown) {
    setAction({ loading: true, error: null });
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as unknown as ApiError & T;
      if (!res.ok) throw new Error(data.error?.message ?? "请求失败");
      return data as T;
    } catch (e) {
      setAction({ loading: false, error: e instanceof Error ? e.message : "未知错误" });
      return null;
    } finally {
      setAction((s) => ({ ...s, loading: false }));
    }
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

        {stage === "videos" || stage === "completed" ? (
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

        {stage === "videos" || stage === "completed" ? (
          <button
            onClick={async () => {
              const data = await runPostWithJson<{ ok?: boolean; url?: string }>(
                "/api/generate/compose",
                { projectId: props.project.id }
              );
              if (data?.url) setMergedUrl(data.url);
              router.refresh();
            }}
            disabled={action.loading}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          >
            合成
          </button>
        ) : null}

        {stage === "videos" || stage === "completed" ? (
          <button
            onClick={() => {
              const exportUrl = `/api/generate/export?projectId=${encodeURIComponent(
                props.project.id
              )}`;
              window.open(exportUrl, "_blank");
            }}
            disabled={action.loading}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
          >
            导出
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

      {mergedUrl ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">合成视频</div>
          <video src={mergedUrl} controls className="mt-2 w-full rounded-md" />
        </div>
      ) : null}

      <div className="flex flex-col gap-4">
        {props.project.scenes.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            暂无分镜。
          </div>
        ) : (
          props.project.scenes.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-medium">分镜 {s.order_index}</div>
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>图片: {s.image_status}</span>
                  <span>视频: {s.video_status}</span>
                </div>
              </div>
              <div className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                {s.description}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    runPost("/api/generate/images", {
                      projectId: props.project.id,
                      sceneId: s.id,
                    })
                  }
                  disabled={action.loading}
                  className={cn(
                    "inline-flex h-9 items-center justify-center rounded-md border px-3 text-xs font-medium",
                    action.loading
                      ? "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  )}
                >
                  重新生成图片
                </button>
                <button
                  onClick={() =>
                    runPost("/api/generate/videos", {
                      projectId: props.project.id,
                      sceneId: s.id,
                    })
                  }
                  disabled={action.loading || !s.image?.url}
                  className={cn(
                    "inline-flex h-9 items-center justify-center rounded-md border px-3 text-xs font-medium",
                    action.loading || !s.image?.url
                      ? "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
                  )}
                >
                  重新生成视频
                </button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">图片</div>
                  {s.image?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.image.url}
                      alt={`scene-${s.order_index}`}
                      className="mt-2 w-full rounded-md object-cover"
                    />
                  ) : (
                    <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                      暂无图片
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
                  <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">视频</div>
                  {s.video?.url ? (
                    <video
                      src={s.video.url}
                      controls
                      className="mt-2 w-full rounded-md"
                    />
                  ) : (
                    <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                      {s.video?.task_id ? `任务中: ${s.video.task_id}` : "暂无视频"}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
