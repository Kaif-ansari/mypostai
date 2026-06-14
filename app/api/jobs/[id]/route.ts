import { NextResponse } from "next/server";
import { getJob } from "@/lib/job-store";
import { rerenderClip } from "@/lib/processor";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const job = await getJob((await params).id);
  return job ? NextResponse.json(job) : NextResponse.json({ error: "Project not found." }, { status: 404 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await request.json() as { clipId: string; start: number; end: number };
    const clip = await rerenderClip((await params).id, body.clipId, Number(body.start), Number(body.end));
    return NextResponse.json(clip);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not render clip." }, { status: 400 });
  }
}
