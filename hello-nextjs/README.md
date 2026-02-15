This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## 本地保存生成的视频

默认情况下，视频生成完成后会把火山返回的远程 URL 写入数据库并在页面中播放。

如果你希望“生成成功后自动下载并保存到本地文件夹”，在 `.env.local` 增加任意一个开关即可启用：

```bash
SAVE_VIDEOS_LOCAL=1
# 或
SAVE_MEDIA_LOCAL=1
```

启用后：

- 视频会保存到：`hello-nextjs/public/generated/videos/<sceneId>-<taskId>.mp4`
- 数据库里保存并展示的地址会变为站内路径：`/generated/videos/<sceneId>-<taskId>.mp4`

注意：这依赖本地/自建服务器的文件系统。在无持久化磁盘的部署环境（例如部分 Serverless）中不建议开启。

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
