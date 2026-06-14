import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ZipArchive } from "archiver";
import { createWriteStream } from "node:fs";
import { getJob, saveJob, updateJob } from "./job-store";
import type { Clip, VideoJob } from "./types";

const ytDlpPath = path.join(process.cwd(), "node_modules", "youtube-dl-exec", "bin", process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const ffmpegPath = path.join(process.cwd(), "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
const outputRoot = path.join(process.cwd(), "public", "generated");

function run(command: string, args: string[], timeoutMs = 10 * 60 * 1000) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill("SIGKILL");
      reject(new Error(`Processing timed out after ${Math.round(timeoutMs / 1000)} seconds.`));
    }, timeoutMs);
    child.stdout.on("data", chunk => stdout += chunk);
    child.stderr.on("data", chunk => stderr += chunk);
    child.on("error", error => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    child.on("close", code => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      code === 0 ? resolve(stdout) : reject(new Error(stderr.trim() || `${command} exited with ${code}`));
    });
  });
}

function parseTimestamp(value: string) {
  const parts = value.split(":").map(Number);
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function cleanCaption(text: string) {
  return text
    .replace(/<\d\d:\d\d:\d\d\.\d+>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/\s+/g, " ")
    .replace(/^>\s*>\s*/, "")
    .trim();
}

function parseVtt(raw: string) {
  const rows: { start: number; end: number; text: string }[] = [];
  const blocks = raw.replace(/\r/g, "").split("\n\n");
  for (const block of blocks) {
    const lines = block.split("\n").filter(Boolean);
    const timingIndex = lines.findIndex(line => line.includes("-->"));
    if (timingIndex < 0) continue;
    const [from, to] = lines[timingIndex].split("-->").map(value => value.trim().split(" ")[0]);
    const captionLines = lines.slice(timingIndex + 1).map(cleanCaption).filter(Boolean);
    const text = captionLines.at(-1) || "";
    const previous = rows.at(-1);
    if (text && text !== previous?.text) rows.push({ start: parseTimestamp(from), end: parseTimestamp(to), text });
  }
  return rows;
}

function detectClips(rows: ReturnType<typeof parseVtt>, duration: number): Clip[] {
  const strongSignals = /\b(secret|mistake|truth|never|always|best|worst|stop|important|learned|believe|problem|imagine|actually|counterintuitive|surprising)\b/gi;
  const hookSignals = /^(why|how|what if|the biggest|the best|the worst|here's|this is|most people|you should|you need|never|stop)\b/i;
  const candidates = rows.map((row, index) => {
    const nearby = rows.slice(index).filter(item => item.start < row.start + 48);
    const text = nearby.map(item => item.text).join(" ");
    const words = text.toLowerCase().match(/[a-z0-9']+/g) || [];
    const uniqueRatio = words.length ? new Set(words).size / words.length : 0;
    const signalCount = (text.match(strongSignals) || []).length;
    const questions = (text.match(/\?/g) || []).length;
    const numbers = (text.match(/\b\d+(?:%|x)?\b/gi) || []).length;
    const hookBonus = hookSignals.test(row.text) ? 8 : 0;
    const repetitionPenalty = uniqueRatio < .48 ? 12 : uniqueRatio < .58 ? 5 : 0;
    const score = Math.round(Math.max(55, Math.min(96, 58 + signalCount * 3 + questions * 4 + Math.min(numbers, 2) * 2 + hookBonus - repetitionPenalty)));
    const endRow = nearby.at(-1) || row;
    return {
      start: Math.max(0, row.start - 1),
      end: Math.min(duration, Math.max(row.start + 28, endRow.end + 1)),
      text,
      score
    };
  }).sort((a, b) => b.score - a.score);

  const selected: typeof candidates = [];
  for (const candidate of candidates) {
    if (selected.every(item => Math.abs(item.start - candidate.start) > 75)) selected.push(candidate);
    if (selected.length === 5) break;
  }

  if (!selected.length) {
    const count = Math.min(5, Math.max(1, Math.floor(duration / 60)));
    for (let index = 0; index < count; index++) {
      const start = Math.max(0, Math.min(duration - 30, ((index + 1) * duration) / (count + 1)));
      selected.push({ start, end: Math.min(duration, start + 35), text: "No English captions were available for transcript-based analysis.", score: 70 });
    }
  }

  return selected.map((item, index) => ({
    id: `clip-${index + 1}`,
    title: item.text.split(/[.!?]/)[0].trim().slice(0, 80) || `Moment ${index + 1}`,
    start: Math.round(item.start),
    end: Math.round(item.end),
    score: item.score,
    transcript: item.text.slice(0, 700),
    exports: []
  }));
}

const formats = [
  { id: "vertical", aspect: "9:16" as const, width: 720, height: 1280 },
  { id: "portrait", aspect: "4:5" as const, width: 720, height: 900 },
  { id: "square", aspect: "1:1" as const, width: 720, height: 720 },
  { id: "landscape", aspect: "16:9" as const, width: 1280, height: 720 }
];

const platformExports = [
  { platform: "TikTok", label: "Vertical video", formatId: "vertical" },
  { platform: "YouTube Shorts", label: "Short", formatId: "vertical" },
  { platform: "Instagram Reels", label: "Reel", formatId: "vertical" },
  { platform: "Instagram Feed", label: "Portrait feed", formatId: "portrait" },
  { platform: "Facebook Reels", label: "Vertical reel", formatId: "vertical" },
  { platform: "Facebook Feed", label: "Portrait feed", formatId: "portrait" },
  { platform: "LinkedIn", label: "Square video", formatId: "square" },
  { platform: "LinkedIn", label: "Landscape video", formatId: "landscape" },
  { platform: "X", label: "Square video", formatId: "square" }
];

async function renderClip(jobId: string, source: string, clip: Clip, sourceStart = clip.start) {
  const jobDir = path.join(outputRoot, jobId);
  const masters = formats.map(format => {
    const name = `${clip.id}-${format.id}-${format.width}x${format.height}.mp4`;
    return { ...format, name, target: path.join(jobDir, name), path: `/generated/${jobId}/${name}` };
  });
  const filters = formats.map((format, index) =>
    `[v${index}]scale=${format.width}:${format.height}:force_original_aspect_ratio=decrease,pad=${format.width}:${format.height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1[out${index}]`
  );
  const args = [
    "-y", "-ss", String(sourceStart), "-t", String(clip.end - clip.start), "-i", source,
    "-filter_complex", `[0:v]split=${formats.length}${formats.map((_, index) => `[v${index}]`).join("")};${filters.join(";")}`
  ];
  for (let index = 0; index < masters.length; index++) {
    args.push(
      "-map", `[out${index}]`, "-map", "0:a?",
      "-c:v", "libx264", "-preset", "ultrafast", "-crf", "27",
      "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart",
      masters[index].target
    );
  }
  await run(ffmpegPath, args);
  const exports = platformExports.map(item => {
    const master = masters.find(format => format.id === item.formatId)!;
    return {
      platform: item.platform,
      label: item.label,
      aspect: master.aspect,
      width: master.width,
      height: master.height,
      path: master.path
    };
  });
  return { ...clip, exports };
}

async function downloadClipSource(job: VideoJob, clip: Clip) {
  const jobDir = path.join(outputRoot, job.id);
  const prefix = `${clip.id}-source`;
  const template = path.join(jobDir, `${prefix}.%(ext)s`);
  await run(ytDlpPath, [
    "--no-playlist", "--no-warnings", "--socket-timeout", "15", "--retries", "2",
    "--fragment-retries", "2", "--concurrent-fragments", "12",
    "--download-sections", `*${clip.start}-${clip.end}`,
    "-f", "best[height<=720][ext=mp4]/best[height<=720]/best",
    "--ffmpeg-location", ffmpegPath, "-o", template, job.url
  ], 4 * 60 * 1000);
  const file = (await readdir(jobDir)).find(item => item.startsWith(`${prefix}.`));
  if (!file) throw new Error(`Could not download source range for ${clip.id}.`);
  return path.join(jobDir, file);
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, task: (item: T, index: number) => Promise<R>) {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await task(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function makeZip(job: VideoJob) {
  const jobDir = path.join(outputRoot, job.id);
  const zipName = `${job.id}-all-clips.zip`;
  const target = path.join(jobDir, zipName);
  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(target);
    const archive = new ZipArchive({ zlib: { level: 0 } });
    output.on("close", () => resolve());
    archive.on("error", reject);
    archive.pipe(output);
    for (const clip of job.clips) {
      const uniqueFiles = new Map(clip.exports.map(file => [file.path, file]));
      for (const file of uniqueFiles.values()) {
        archive.file(path.join(process.cwd(), "public", file.path), { name: `${clip.id}/${file.aspect}-${file.width}x${file.height}.mp4` });
      }
    }
    archive.finalize();
  });
  return `/generated/${job.id}/${zipName}`;
}

export async function processJob(id: string) {
  const job = await getJob(id);
  if (!job) return;
  const jobDir = path.join(outputRoot, id);
  await mkdir(jobDir, { recursive: true });
  try {
    await updateJob(id, { status: "processing", progress: 5, stage: "Reading YouTube metadata" });
    const metadataRaw = await run(ytDlpPath, [
      "--dump-single-json", "--no-playlist", "--no-warnings", "--socket-timeout", "15",
      "--retries", "2", "--extractor-retries", "2", job.url
    ], 45 * 1000);
    const metadata = JSON.parse(metadataRaw) as {
      title: string;
      duration: number;
      thumbnail?: string;
      uploader?: string;
      formats?: { height?: number; ext?: string; vcodec?: string; acodec?: string; filesize?: number; filesize_approx?: number }[];
    };
    if (!metadata.duration || metadata.duration > 5400) throw new Error("Free-trial processing supports videos up to 90 minutes.");
    await updateJob(id, { title: metadata.title, duration: metadata.duration, thumbnail: metadata.thumbnail, channel: metadata.uploader, progress: 15, stage: "Finding the strongest moments" });
    await run(ytDlpPath, [
      "--no-playlist", "--no-warnings", "--socket-timeout", "15", "--retries", "2",
      "--skip-download", "--write-auto-subs", "--write-subs", "--sub-langs", "en,en-US,en-GB",
      "--sub-format", "vtt", "-o", path.join(jobDir, "captions"), job.url
    ], 60 * 1000).catch(() => "");
    const captionFile = (await readdir(jobDir)).find(file => file.endsWith(".vtt"));
    const rows = captionFile ? parseVtt(await readFile(path.join(jobDir, captionFile), "utf8")) : [];
    const clips = detectClips(rows, metadata.duration);
    await writeFile(path.join(jobDir, "transcript.json"), JSON.stringify(rows, null, 2));
    const progressive = metadata.formats
      ?.filter(format => format.ext === "mp4" && format.vcodec !== "none" && format.acodec !== "none" && (format.height || 0) <= 720)
      .sort((a, b) => (b.height || 0) - (a.height || 0))[0];
    const sourceBytes = progressive?.filesize || progressive?.filesize_approx || Number.POSITIVE_INFINITY;
    const useFullSource = sourceBytes <= 300 * 1024 * 1024;
    let fullSource: string | null = null;

    if (useFullSource) {
      await updateJob(id, { clips, progress: 28, stage: "Fast-downloading compact source", capabilities: { ...job.capabilities, transcript: rows.length > 0 } });
      const sourceTemplate = path.join(jobDir, "source.%(ext)s");
      await run(ytDlpPath, [
        "--no-playlist", "--no-warnings", "--socket-timeout", "15", "--retries", "2",
        "--fragment-retries", "2", "--concurrent-fragments", "12",
        "-f", "best[height<=720][ext=mp4]/best[height<=720]/best",
        "--ffmpeg-location", ffmpegPath, "-o", sourceTemplate, job.url
      ], 6 * 60 * 1000);
      fullSource = path.join(jobDir, (await readdir(jobDir)).find(file => file.startsWith("source.")) || "source.mp4");
    } else {
      await updateJob(id, { clips, progress: 28, stage: "Large video detected · fetching only clip ranges", capabilities: { ...job.capabilities, transcript: rows.length > 0 } });
    }

    let completedCount = 0;
    const rendered = await mapWithConcurrency(clips, 2, async (clip) => {
      const source = fullSource || await downloadClipSource(job, clip);
      const result = await renderClip(id, source, clip, fullSource ? clip.start : 0);
      completedCount++;
      await updateJob(id, {
        progress: 28 + Math.round((completedCount / clips.length) * 62),
        stage: `Downloaded and rendered ${completedCount} of ${clips.length} clips`
      });
      return result;
    });
    const completed = await updateJob(id, { clips: rendered, progress: 94, stage: "Creating project ZIP" });
    if (!completed) return;
    const zipPath = await makeZip(completed);
    await updateJob(id, { zipPath, status: "completed", progress: 100, stage: "Ready to download" });
  } catch (error) {
    await updateJob(id, { status: "failed", stage: "Processing failed", error: error instanceof Error ? error.message : "Unknown processing error" });
  }
}

export async function rerenderClip(jobId: string, clipId: string, start: number, end: number) {
  const job = await getJob(jobId);
  if (!job) throw new Error("Project not found.");
  const clip = job.clips.find(item => item.id === clipId);
  if (!clip) throw new Error("Clip not found.");
  if (start < 0 || end <= start || end - start > 90 || (job.duration && end > job.duration)) throw new Error("Choose a valid clip between 1 and 90 seconds.");
  const nextClip = { ...clip, start, end, exports: [] };
  const jobFiles = await readdir(path.join(outputRoot, jobId));
  const fullSourceFile = jobFiles.find(file => file.startsWith("source."));
  const source = fullSourceFile ? path.join(outputRoot, jobId, fullSourceFile) : await downloadClipSource(job, nextClip);
  const rendered = await renderClip(jobId, source, nextClip, fullSourceFile ? start : 0);
  const clips = job.clips.map(item => item.id === clipId ? rendered : item);
  await saveJob({ ...job, clips });
  return rendered;
}
