# Spring FES Video - 架构设计文档（核心功能版）

## 项目概述

用户输入故事与风格 → LLM拆解分镜 → 生成分镜图片 → 生成视频 → 展示结果

---

## 技术栈

| 层级 | 技术选型 |
|-----|---------|
| 前端 | Next.js 14+ (App Router) + TypeScript + Tailwind CSS |
| 后端 | Next.js API Routes |
| 数据库 | SQLite |
| 认证 | 无 |
| 文件存储 | 无对象存储，数据库只记录生成结果 URL |
| LLM | 智谱AI glm-4.5-air (coding端点) |
| 图片生成 | 火山引擎 Doubao-Seedream3.0  | Seedream 4.0
| 视频生成 | 火山引擎  Doubao-Seedance-1.0-pro-fast （优先） /Seedance 1.5 pro 

---

## 1. 系统架构图

```mermaid
graph TB
    subgraph Frontend["前端 (Next.js)"]
        UI[用户界面]
        Pages[页面路由]
        Components[组件库]
    end

    subgraph Backend["后端 (Next.js API)"]
        API[API Routes]
        Services[业务服务层]
    end

    subgraph Storage["本地存储"]
        DB[(SQLite)]
    end

    subgraph External["外部AI服务"]
        Zhipu[智谱AI GLM<br/>故事→分镜]
        VolcImage[火山引擎 Seedream<br/>图片生成]
        VolcVideo[火山引擎 Seedance<br/>视频生成]
    end

    UI --> Pages
    Pages --> Components
    UI --> API
    API --> Services
    Services --> DB
    Services --> Zhipu
    Services --> VolcImage
    Services --> VolcVideo
```

---

## 2. 核心业务流程图

> **关键特性**: 端到端自动生成，尽量减少交互步骤

```mermaid
flowchart TD
    Start([用户开始]) --> Input[输入故事 + 选择风格]
    Input --> CreateProject[创建项目]
    CreateProject --> GenScenes[生成分镜描述]
    GenScenes --> GenImages[生成分镜图片]
    GenImages --> GenVideos[创建视频任务]
    GenVideos --> PollVideos[轮询视频状态]
    PollVideos --> ShowVideos[展示结果]
    ShowVideos --> End([结束])
```

### 用户交互流程

```mermaid
stateDiagram-v2
    [*] --> 项目创建
    项目创建 --> 分镜生成中
    分镜生成中 --> 图片生成中
    图片生成中 --> 视频生成中
    视频生成中 --> 项目完成
    项目完成 --> [*]
```

---

## 3. 数据模型图

```mermaid
erDiagram
    projects ||--o{ scenes : contains
    scenes ||--o| images : has
    scenes ||--o| videos : has

    projects {
        uuid id PK
        string title
        text story "用户输入的故事"
        string style "画面风格"
        string stage "当前阶段: draft/scenes/images/videos/completed"
        datetime created_at
        datetime updated_at
    }

    scenes {
        uuid id PK
        uuid project_id FK
        int order_index "分镜顺序"
        text description "分镜描述"
        string image_status "图片状态: pending/processing/completed/failed"
        string video_status "视频状态: pending/processing/completed/failed"
        datetime created_at
    }

    images {
        uuid id PK
        uuid scene_id FK
        string url "公开URL"
        int width
        int height
        int version "版本号(重新生成时+1)"
        datetime created_at
    }

    videos {
        uuid id PK
        uuid scene_id FK
        string url "公开URL"
        int duration "时长(秒)"
        string task_id "火山引擎任务ID"
        int version "版本号(重新生成时+1)"
        datetime created_at
    }
```

### 状态流转说明

| 字段 | 可能值 | 说明 |
|-----|-------|------|
| project.stage | draft | 刚创建，还没开始 |
| | scenes | 分镜阶段（生成/确认中） |
| | images | 图片阶段（生成/确认中） |
| | videos | 视频阶段（生成/确认中） |
| | completed | 全部完成 |
| scene.image_status | pending | 等待生成图片 |
| | processing | 图片生成中 |
| | completed | 图片已生成 |
| | failed | 生成失败 |
| scene.video_status | pending | 等待生成视频 |
| | processing | 视频生成中（轮询中） |
| | completed | 视频已生成 |
| | failed | 生成失败 |

---

## 4. 页面结构图

```mermaid
graph TB
    subgraph Main["主要页面"]
        HomePage[首页 /]
        ProjectsPage[项目列表 /projects]
        CreatePage[创建项目 /create]
        DetailPage[项目详情 /projects/:id]
    end

    subgraph DetailFeatures["项目详情页功能"]
        StorySection[故事展示区]
        StyleSelector[风格选择器]
        ScenesList[分镜列表]
        SceneCard[分镜卡片<br/>图片+视频+描述]
        Actions[操作按钮<br/>重新生成/下载]
    end

    HomePage --> CreatePage
    HomePage --> ProjectsPage
    LoginPage --> HomePage
    RegisterPage --> LoginPage
    ProjectsPage --> DetailPage
    CreatePage --> DetailPage

    DetailPage --> StorySection
    DetailPage --> StyleSelector
    DetailPage --> ScenesList
    ScenesList --> SceneCard
    DetailPage --> Actions
```

---

## 5. API 设计

### 项目 API

| 方法 | 路径 | 描述 |
|-----|------|-----|
| POST | /api/projects | 创建项目 |
| GET | /api/projects | 获取项目列表 |
| GET | /api/projects/:id | 获取项目详情（包含所有分镜及其媒体） |
| PATCH | /api/projects/:id | 更新项目（标题、故事、风格） |
| DELETE | /api/projects/:id | 删除项目 |

### 生成 API

| 方法 | 路径 | 描述 |
|-----|------|-----|
| POST | /api/generate/scenes | LLM拆解故事→生成所有分镜描述 |
| POST | /api/generate/images | 批量生成所有分镜图片 |
| GET | /api/generate/video/:taskId | 查询视频任务状态 |
| POST | /api/generate/videos | 批量创建所有分镜视频任务 |

---

## 6. 外部 API 集成

### 6.1 智谱AI GLM (故事→分镜)

```
端点: https://open.bigmodel.cn/api/coding/paas/v4/chat/completions
认证: Bearer Token
模型: glm-4.7
```

请求示例:
```json
{
  "model": "glm-4.7",
  "messages": [
    {
      "role": "system",
      "content": "你是一个专业的分镜师，将故事拆解成多个分镜描述..."
    },
    {
      "role": "user",
      "content": "故事内容..."
    }
  ]
}
```

### 6.2 火山引擎 Seedream (图片生成)

```
端点: https://ark.cn-beijing.volces.com/api/v3/images/generations
认证: Bearer Token
模型: doubao-seedream-4-5-251128
```

请求示例:
```json
{
  "model": "doubao-seedream-4-5-251128",
  "prompt": "分镜描述 + 风格描述",
  "size": "2K",
  "response_format": "url",
  "watermark": false
}
```

### 6.3 火山引擎 Seedance (视频生成)

```
创建任务: POST https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks
查询任务: GET https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks/{task_id}
认证: Bearer Token
模型: doubao-seedance-1-5-pro-251215
```

请求示例:
```json
{
  "model": "doubao-seedance-1-5-pro-251215",
  "content": [
    {
      "type": "text",
      "text": "动作描述..."
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "https://image-url.png"
      }
    }
  ],
  "generate_audio": true,
  "ratio": "adaptive",
  "duration": 5,
  "watermark": false
}
```

---

## 7. 画面风格选项

| 风格ID | 风格名称 | 描述 |
|-------|---------|-----|
| anime | 动漫风格 | 日本动漫风格 |
| realistic | 写实风格 | 真实照片质感 |
| watercolor | 水彩风格 | 水彩画效果 |
| oil_painting | 油画风格 | 古典油画质感 |
| 3d | 3D渲染 | 三维渲染风格 |
| sketch | 素描风格 | 铅笔素描效果 |
| cyberpunk | 赛博朋克 | 科幻霓虹风格 |

---

## 8. 环境变量

```env
# SQLite
SQLITE_DB_PATH=./data/app.db

# 智谱AI
ZHIPU_API_KEY=your_zhipu_api_key

# 火山引擎
VOLC_API_KEY=your_volc_api_key
```
