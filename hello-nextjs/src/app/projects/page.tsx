import Link from "next/link";
import { listProjects } from "@/lib/db/projects";
import { cn } from "@/lib/utils";

export default function ProjectsPage() {
  const projects = listProjects({ limit: 50, offset: 0 });

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">项目列表</h1>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              首页
            </Link>
            <Link
              href="/create"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              创建新项目
            </Link>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            暂无项目，先去创建一个。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className={cn(
                  "rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:bg-zinc-900"
                )}
              >
                <div className="text-base font-medium">{p.title}</div>
                <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  风格: {p.style}
                </div>
                <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  阶段: {p.stage}
                </div>
                <div className="mt-3 line-clamp-3 text-sm text-zinc-700 dark:text-zinc-300">
                  {p.story}
                </div>
                <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                  创建时间: {new Date(p.created_at).toLocaleString()}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

