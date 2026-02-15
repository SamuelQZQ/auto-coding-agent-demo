import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectById } from "@/lib/db/projects";
import { StageIndicator } from "@/components/project/StageIndicator";
import { ProjectDetailClient } from "@/components/project/ProjectDetailClient";

export default async function ProjectDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const project = getProjectById(id);
  if (!project) notFound();

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{project.title}</h1>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              风格: {project.style} · 创建时间:{" "}
              {new Date(project.created_at).toLocaleString()}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/projects"
              className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              返回列表
            </Link>
            <Link
              href="/create"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              新建项目
            </Link>
          </div>
        </div>

        <StageIndicator stage={project.stage} />

        <ProjectDetailClient project={project} />

        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-medium">故事</div>
          <div className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
            {project.story}
          </div>
        </div>
      </main>
    </div>
  );
}
