export type JobStatus = "queued" | "processing" | "completed" | "failed";

export type ExportFile = {
  platform: string;
  label: string;
  aspect: "9:16" | "4:5" | "1:1" | "16:9";
  width: number;
  height: number;
  path: string;
};

export type Clip = {
  id: string;
  title: string;
  start: number;
  end: number;
  score: number;
  transcript: string;
  exports: ExportFile[];
};

export type VideoJob = {
  id: string;
  url: string;
  title: string;
  thumbnail?: string;
  duration?: number;
  channel?: string;
  status: JobStatus;
  progress: number;
  stage: string;
  error?: string;
  createdAt: string;
  clips: Clip[];
  zipPath?: string;
  capabilities: {
    transcript: boolean;
    smartReframing: boolean;
    publishing: boolean;
  };
};
