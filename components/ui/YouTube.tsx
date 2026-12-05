"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "./Icon";
import { track } from "@/lib/tracking";

/**
 * Lightweight, privacy-friendly YouTube (or direct MP4) embed: shows a poster until clicked, then loads
 * youtube-nocookie. Tracks play + 25/50/75/100% progress via the IFrame API postMessage feed.
 */
export function YouTube({
  id,
  mp4,
  title,
  label,
  poster,
  variant = "plain",
  eyebrow,
  headline,
}: {
  /** YouTube video id. Optional when an mp4 URL is given instead. */
  id?: string | null;
  /** Direct MP4 URL (CDN). Used instead of YouTube when set. */
  mp4?: string | null;
  title: string;
  label?: string;
  poster?: string;
  variant?: "plain" | "vsl";
  eyebrow?: string;
  headline?: React.ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  const marks = useRef(new Set<number>());
  const vid = id || mp4 || title;
  const playable = Boolean(id || mp4);

  function mark(pct: number) {
    [25, 50, 75, 95].forEach((m) => {
      if (pct >= m && !marks.current.has(m)) {
        marks.current.add(m);
        track("video_progress", { video_id: vid, video_title: title, percent: m });
      }
    });
  }

  function start() {
    if (!playable) return;
    setPlaying(true);
    track("video_start", { video_id: vid, video_title: title });
    if (!id) return; // mp4 progress comes from <video onTimeUpdate>
    const onMsg = (e: MessageEvent) => {
      if (typeof e.data !== "string" || !e.origin.includes("youtube")) return;
      try {
        const d = JSON.parse(e.data);
        const info = d?.info;
        if (info?.currentTime && info?.duration) mark((info.currentTime / info.duration) * 100);
      } catch {}
    };
    window.addEventListener("message", onMsg);
  }

  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&playsinline=1`;

  return (
    <div className={variant === "vsl" ? "vsl" : "yt"}>
      {playing && !id && mp4 ? (
        <video
          src={mp4}
          poster={poster}
          title={title}
          className="yt-frame"
          controls
          autoPlay
          playsInline
          preload="metadata"
          controlsList="nodownload"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration) mark((v.currentTime / v.duration) * 100);
          }}
        />
      ) : playing ? (
        <iframe
          src={src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="yt-frame"
          onLoad={(e) => {
            // subscribe to progress events
            e.currentTarget.contentWindow?.postMessage(JSON.stringify({ event: "listening", id }), "*");
          }}
        />
      ) : (
        <button type="button" className="yt-poster" onClick={start} disabled={!playable} aria-label={`Play video: ${title}`}>
          {variant === "vsl" ? (
            <span className="vsl-inner">
              <span className="vsl-copy">
                {eyebrow && <small>{eyebrow}</small>}
                <strong>{headline}</strong>
              </span>
              <span className="vsl-photo" style={{ backgroundImage: `url(${poster || (id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : "")})` }} />
            </span>
          ) : (
            <Image src={poster || `https://i.ytimg.com/vi/${id ?? ""}/hqdefault.jpg`} alt="" fill unoptimized={!poster} sizes="(max-width: 768px) 100vw, 600px" style={{ objectFit: "cover" }} />
          )}
          {playable && (
            <span className={variant === "vsl" ? "play" : "play play-sm"}>
              <Icon name="play" />
            </span>
          )}
          {label && <span className="vsl-label">{label}</span>}
        </button>
      )}
    </div>
  );
}
