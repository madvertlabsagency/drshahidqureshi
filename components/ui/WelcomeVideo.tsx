"use client";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/tracking";
import { markWelcomeShown, welcomeVideoEl } from "@/lib/welcomeVideo";

/**
 * Dr. Shahid's welcome video after a funnel A application. Plays WITH sound automatically:
 * the same <video> element was unlocked in the form's submit tap (primeWelcomeVideo).
 * If a browser still refuses sound, it plays muted with a big "Tap for sound" button,
 * and if it refuses to play at all the button reads "Play video".
 */
export function WelcomeVideo() {
  const box = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = welcomeVideoEl();
    box.current?.prepend(v);
    markWelcomeShown();
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.currentTime = 0;
    v.muted = false;
    v.controls = true;
    v.play()
      .then(() => setMuted(false))
      .catch(() => {
        // Sound not allowed here: start muted and offer the button.
        v.muted = true;
        v.controls = false;
        setMuted(true);
        v.play().catch(() => setPlaying(false));
      });
    return () => {
      v.pause();
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.remove();
    };
  }, []);

  const unmute = () => {
    const v = welcomeVideoEl();
    v.muted = false;
    v.controls = true;
    setMuted(false);
    if (!playing) v.currentTime = 0;
    v.play().catch(() => {});
    track("welcome_video_sound", {});
  };

  return (
    <div className="welcome-video-wrap" ref={box}>
      {muted && (
        <button type="button" className="welcome-sound" onClick={unmute}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={playing ? "M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" : "M8 5v14l11-7z"} /></svg>
          {playing ? "Tap for sound" : "Play video"}
        </button>
      )}
    </div>
  );
}
