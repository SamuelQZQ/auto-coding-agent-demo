export default function Loading() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <main className="mx-auto flex max-w-xl flex-col items-center justify-center gap-3 px-6 py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-800 dark:border-t-zinc-100" />
        <div className="text-sm text-zinc-600 dark:text-zinc-400">加载中...</div>
      </main>
    </div>
  );
}

