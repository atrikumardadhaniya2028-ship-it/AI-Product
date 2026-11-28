"use client";
import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 60;
const MAX_BYTES = 2 * 1024 * 1024;

/** webm/opus where supported (Android, desktop); iPhones only record mp4. */
function pickType() {
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

export default function Recorder({ onText, onError, disabled }: { onText: (text: string) => void; onError: (msg: string) => void; disabled?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "uploading">("idle");
  const [secs, setSecs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(0);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  async function start() {
    onError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return onError("This browser can't record audio. Type the invoice instead.");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      const name = (e as DOMException).name;
      return onError(name === "NotAllowedError" ? "Microphone is blocked. Allow it in your browser settings, then try again." : "Couldn't start the microphone. Type the invoice instead.");
    }
    const type = pickType();
    const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      const blob = new Blob(chunks, { type: r.mimeType || type || "audio/webm" });
      if (Date.now() - started.current < 1000 || blob.size < 1500) {
        setState("idle");
        return onError("That was too short. Hold on a little longer and say who, what and how much.");
      }
      if (blob.size > MAX_BYTES) {
        setState("idle");
        return onError("That recording is too big. Keep it under a minute.");
      }
      setState("uploading");
      try {
        const body = new FormData();
        body.append("audio", blob, "note");
        const res = await fetch("/api/transcribe", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Transcription failed. Try again.");
        if (!json.text) onError("We didn't catch anything. Try again a bit closer to the phone.");
        else onText(json.text);
      } catch (e) {
        onError(e instanceof Error ? e.message : "Transcription failed. Try again.");
      } finally {
        setState("idle");
      }
    };
    rec.current = r;
    started.current = Date.now();
    setSecs(0);
    r.start(1000);
    setState("recording");
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started.current) / 1000);
      setSecs(s);
      if (s >= MAX_SECONDS) r.state === "recording" && r.stop();
    }, 250);
  }

  const stop = () => rec.current?.state === "recording" && rec.current.stop();
  const rec_ = state === "recording";
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        {rec_ && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-500/30" />}
        <button
          type="button"
          onClick={rec_ ? stop : start}
          disabled={disabled || state === "uploading"}
          aria-label={rec_ ? "Stop recording" : "Record a voice note"}
          className={`relative grid h-28 w-28 place-items-center rounded-full text-white shadow-xl transition active:scale-95 disabled:opacity-50 ${rec_ ? "bg-red-600 shadow-red-600/30" : "bg-brand shadow-brand/30"}`}
        >
          {state === "uploading" ? (
            <span aria-hidden className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
          ) : rec_ ? (
            <span aria-hidden className="h-9 w-9 rounded-lg bg-white" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" />
            </svg>
          )}
        </button>
      </div>
      <p aria-live="polite" className={`mt-3 text-sm font-medium ${rec_ ? "text-red-600" : "text-ink/55"}`}>
        {state === "uploading" ? "Listening to your note…" : rec_ ? `${mmss(secs)} / ${mmss(MAX_SECONDS)} · tap to stop` : "Tap to record · up to 60s"}
      </p>
      {rec_ && (
        <div className="mt-2 h-1 w-40 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-red-600 transition-all" style={{ width: `${(secs / MAX_SECONDS) * 100}%` }} />
        </div>
      )}
    </div>
  );
}
