import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { VideoJob } from "./types";

const dataDir = path.join(process.cwd(), "data", "jobs");

async function ensureDir() {
  await mkdir(dataDir, { recursive: true });
}

export async function saveJob(job: VideoJob) {
  await ensureDir();
  await writeFile(path.join(dataDir, `${job.id}.json`), JSON.stringify(job, null, 2));
}

export async function getJob(id: string) {
  try {
    return JSON.parse(await readFile(path.join(dataDir, `${id}.json`), "utf8")) as VideoJob;
  } catch {
    return null;
  }
}

export async function updateJob(id: string, patch: Partial<VideoJob>) {
  const job = await getJob(id);
  if (!job) return null;
  const next = { ...job, ...patch };
  await saveJob(next);
  return next;
}
