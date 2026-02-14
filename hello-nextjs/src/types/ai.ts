export type ZhipuScene = {
  description: string;
};

export type ZhipuScenesResponse = {
  scenes: ZhipuScene[];
};

export type VolcImageResult = {
  url: string;
};

export type VolcVideoTask = {
  taskId: string;
};

export type VolcVideoStatus =
  | { status: "processing" }
  | { status: "failed"; error?: string }
  | { status: "succeeded"; url: string; duration?: number };
