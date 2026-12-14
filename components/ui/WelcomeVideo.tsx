"use client";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/tracking";

/**
 * Dr. Shahid's welcome video after a funnel A application.
 * Phones (iOS Safari, Instagram/Facebook in-app browsers) only allow autoplay when muted,
 * so it starts muted and shows a big "Tap for sound" button; if autoplay is blocked anyway,
 * the same button starts it with sound.
 */
export function WelcomeVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // React does not reliably set the muted attribute; autoplay needs it
    v.play().catch(() => setPlaying(false));
  }, []);

  const unmute = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    setMuted(false);
    if (!playing) v.currentTime = 0;
    v.play().catch(() => {});
    track("welcome_video_sound", {});
  };

  return (
    <div className="welcome-video-wrap">
      <video
        ref={ref}
        className="welcome-video"
        src={src}
        poster={poster}
        playsInline
        autoPlay
        muted
        preload="auto"
        controls={!muted}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {muted && (
        <button type="button" className="welcome-sound" onClick={unmute}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={playing ? "M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" : "M8 5v14l11-7z"} /></svg>
          {playing ? "Tap for sound" : "Play video"}
        </button>
      )}
    </div>
  );
}
