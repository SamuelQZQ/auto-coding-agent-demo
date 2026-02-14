import Link from "next/link";
import { CreateProjectForm } from "@/components/project/CreateProjectForm";

export default function CreatePage() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">创建项目</h1>
          <Link
            href="/projects"
            className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            返回列表
          </Link>
        </div>
        <CreateProjectForm />
      </main>
    </div>
  );
}

