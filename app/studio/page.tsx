"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, ArrowLeft, Check, Clock3, Download, ExternalLink, Film, Link2,
  LoaderCircle, LockKeyhole, Play, RefreshCw, Scissors, Sparkles, Youtube
} from "lucide-react";
import type { Clip, VideoJob } from "@/lib/types";
import "./studio.css";

function formatTime(seconds = 0) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function Capability({ ready, children }: { ready: boolean; children: React.ReactNode }) {
  return <span className={ready ? "cap-ready" : "cap-blocked"}>{ready ? <Check size={12}/> : <LockKeyhole size={12}/>} {children}</span>;
}

function ClipCard({ clip, jobId, onUpdated }: { clip: Clip; jobId: string; onUpdated: (clip: Clip) => void }) {
  const [start, setStart] = useState(clip.start);
  const [end, setEnd] = useState(clip.end);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function rerender() {
    setSaving(true);
    setError("");
    const response = await fetch(`/api/jobs/${jobId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clipId: clip.id, start, end }) });
    const body = await response.json();
    if (response.ok) onUpdated(body);
    else setError(body.error);
    setSaving(false);
  }

  return (
    <article className="real-clip-card">
      <div className="clip-card-top">
        <div className="score-ring"><Sparkles size={13}/><b>{clip.score}</b><small>viral</small></div>
        <div><span className="clip-index">{clip.id.replace("-", " ")}</span><h3>{clip.title}</h3><p>{clip.transcript}</p></div>
      </div>
      <div className="timing-row">
        <label>Start <input type="number" min="0" value={start} onChange={event => setStart(Number(event.target.value))}/></label>
        <label>End <input type="number" min="1" value={end} onChange={event => setEnd(Number(event.target.value))}/></label>
        <span><Clock3 size={13}/>{formatTime(end - start)}</span>
        <button onClick={rerender} disabled={saving}>{saving ? <LoaderCircle className="spin" size={14}/> : <RefreshCw size={14}/>} Re-render</button>
      </div>
      {error ? <div className="inline-error">{error}</div> : null}
      <div className="export-row">
        {clip.exports.map((file, index) => (
          <a href={file.path} download={`${clip.id}-${file.platform.toLowerCase().replaceAll(" ", "-")}-${file.aspect.replace(":", "x")}.mp4`} key={`${file.platform}-${file.label}-${index}`}>
            <span><Film size={15}/><b>{file.platform}</b><small>{file.label} · {file.aspect} · {file.width}x{file.height}</small></span><Download size={15}/>
          </a>
        ))}
      </div>
    </article>
  );
}

export default function StudioPage() {
  const [url, setUrl] = useState("");
  const [job, setJob] = useState<VideoJob | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!job || !["queued", "processing"].includes(job.status)) return;
    const timer = window.setInterval(async () => {
      const response = await fetch(`/api/jobs/${job.id}`, { cache: "no-store" });
      if (response.ok) setJob(await response.json());
    }, 3000);
    return () => window.clearInterval(timer);
  }, [job]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const response = await fetch("/api/jobs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const body = await response.json();
    if (response.ok) setJob(body);
    else setError(body.error);
    setSubmitting(false);
  }

  function updateClip(next: Clip) {
    setJob(current => current ? { ...current, clips: current.clips.map(clip => clip.id === next.id ? next : clip) } : current);
  }

  return (
    <main className="studio-page">
      <header className="product-header">
        <Link href="/" className="product-logo"><span><Play size={12} fill="currentColor"/></span>MyPost<b>AI</b></Link>
        <div><span className="trial-badge">Free access</span><Link href="/"><ArrowLeft size={14}/> Back to site</Link></div>
      </header>

      {!job ? (
        <section className="intake">
          <div className="intake-label"><Sparkles size={14}/> NEW CONTENT PROJECT</div>
          <h1>Turn a YouTube video<br/>into <em>ready-to-post clips.</em></h1>
          <p>Paste a public YouTube URL. MyPostAI analyzes available English captions, finds strong moments, downloads only the needed media, and renders social-ready MP4s for free.</p>
          <form onSubmit={submit}>
            <Youtube size={20}/>
            <input aria-label="YouTube URL" placeholder="https://youtube.com/watch?v=..." value={url} onChange={event => setUrl(event.target.value)} required/>
            <button disabled={submitting}>{submitting ? <LoaderCircle className="spin" size={16}/> : <Sparkles size={16}/>} Analyze video</button>
          </form>
          {error ? <div className="form-error"><AlertCircle size={15}/>{error}</div> : null}
          <div className="real-notice"><AlertCircle size={15}/><p><b>Free processing, no demo data.</b> Long videos use adaptive downloading so only the needed media is fetched when possible. Your clips export as platform-ready MP4s. Publishing and face-tracked reframing stay disabled until their required provider credentials and vision service are configured.</p></div>
          <div className="intake-grid">
            <div><Link2/><b>1. Extract</b><span>Video, audio, metadata, captions</span></div>
            <div><Sparkles/><b>2. Analyze</b><span>Hooks, opinions, useful moments</span></div>
            <div><Scissors/><b>3. Render</b><span>9:16, 4:5, 1:1, and 16:9 MP4s</span></div>
          </div>
        </section>
      ) : (
        <section className="job-view">
          <div className="job-title-row">
            <div>
              <button className="back-button" onClick={() => setJob(null)}><ArrowLeft size={14}/> New project</button>
              <span className="project-kicker">CONTENT PROJECT</span>
              <h1>{job.title}</h1>
              <p>{job.channel || "YouTube"} · {formatTime(job.duration)}</p>
            </div>
            {job.zipPath ? <a className="download-all" href={job.zipPath} download><Download size={16}/> Download project ZIP</a> : null}
          </div>
          <div className="capability-bar">
            <Capability ready={job.capabilities.transcript}>Transcript analysis</Capability>
            <Capability ready>720p MP4 exports</Capability>
            <Capability ready={job.capabilities.smartReframing}>Face-tracked reframing</Capability>
            <Capability ready={job.capabilities.publishing}>Direct publishing</Capability>
          </div>

          {job.status === "failed" ? <div className="job-error"><AlertCircle/><div><b>Processing failed</b><p>{job.error}</p></div><button onClick={() => setJob(null)}>Try another URL</button></div> : null}
          {job.status !== "failed" && job.status !== "completed" ? (
            <div className="progress-panel">
              <div className="progress-icon"><LoaderCircle className="spin"/></div>
              <div><span>PROCESSING VIDEO</span><h2>{job.stage}</h2><p>Long videos can take several minutes. You can keep this page open while the real MP4 exports render.</p><div className="big-progress"><i style={{ width: `${job.progress}%` }}/></div><small>{job.progress}% complete</small></div>
            </div>
          ) : null}

          {job.clips.length ? <div className="results-head"><div><span>AI-DETECTED MOMENTS</span><h2>{job.clips.length} clips from one video</h2></div><a href={job.url} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open source</a></div> : null}
          <div className="real-clips">{job.clips.map(clip => <ClipCard clip={clip} jobId={job.id} onUpdated={updateClip} key={clip.id}/>)}</div>
        </section>
      )}
    </main>
  );
}
