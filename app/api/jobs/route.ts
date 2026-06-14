import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { saveJob } from "@/lib/job-store";
import { processJob } from "@/lib/processor";
import type { VideoJob } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { url?: string } | null;
  let url: URL;
  try {
    url = new URL(body?.url || "");
  } catch {
    return NextResponse.json({ error: "Enter a valid YouTube URL." }, { status: 400 });
  }
  if (!["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname)) {
    return NextResponse.json({ error: "Only YouTube URLs are supported right now." }, { status: 400 });
  }
  const id = randomUUID();
  const job: VideoJob = {
    id, url: url.toString(), title: "Preparing project", status: "queued", progress: 0,
    stage: "Queued", createdAt: new Date().toISOString(), clips: [],
    capabilities: { transcript: false, smartReframing: false, publishing: false }
  };
  await saveJob(job);
  void processJob(id);
  return NextResponse.json(job, { status: 202 });
}
