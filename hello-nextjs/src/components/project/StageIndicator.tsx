"use client";

import type { ProjectStage } from "@/lib/db/types";
import { cn } from "@/lib/utils";

const stages: ProjectStage[] = ["draft", "scenes", "images", "videos", "completed"];

const labels: Record<ProjectStage, string> = {
  draft: "草稿",
  scenes: "分镜",
  images: "图片",
  videos: "视频",
  completed: "完成",
};

export function StageIndicator(props: { stage: ProjectStage }) {
  const idx = stages.indexOf(props.stage);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {stages.map((s, i) => {
        const active = i === idx;
        const done = i < idx;
        return (
          <div
            key={s}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              active &&
                "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900",
              done &&
                "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
              !active &&
                !done &&
                "border-zinc-200 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
            )}
          >
            {labels[s]}
          </div>
        );
      })}
    </div>
  );
}
