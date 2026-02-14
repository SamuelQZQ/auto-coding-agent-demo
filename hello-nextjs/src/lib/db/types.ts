export type ProjectStage = "draft" | "scenes" | "images" | "videos" | "completed";

export type SceneStatus = "pending" | "processing" | "completed" | "failed";

export type Project = {
  id: string;
  title: string;
  story: string;
  style: string;
  stage: ProjectStage;
  created_at: string;
  updated_at: string;
};

export type Scene = {
  id: string;
  project_id: string;
  order_index: number;
  description: string;
  image_status: SceneStatus;
  video_status: SceneStatus;
  created_at: string;
};

export type Image = {
  id: string;
  scene_id: string;
  url: string;
  width: number | null;
  height: number | null;
  version: number;
  created_at: string;
};

export type Video = {
  id: string;
  scene_id: string;
  url: string;
  duration: number | null;
  task_id: string | null;
  version: number;
  created_at: string;
};

export type ProjectDetail = Project & {
  scenes: Array<
    Scene & {
      image: Image | null;
      video: Video | null;
    }
  >;
};
