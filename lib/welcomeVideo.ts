"use client";
/**
 * One shared <video> for Dr. Shahid's welcome message (funnel A thank-you).
 * Phones only allow sound when play() is started inside a tap. The apply form calls
 * primeWelcomeVideo() synchronously in its submit tap: that "unlocks" this element, so the
 * thank-you screen can later play the SAME element with sound, without another tap.
 */
export const WELCOME_SRC = "/video/welcome.mp4";
export const WELCOME_POSTER = "/video/welcome-poster.jpg";

let el: HTMLVideoElement | null = null;
let shown = false;

export function welcomeVideoEl(): HTMLVideoElement {
  if (!el) {
    el = document.createElement("video");
    el.src = WELCOME_SRC;
    el.poster = WELCOME_POSTER;
    el.preload = "auto";
    el.playsInline = true;
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");
    el.className = "welcome-video";
  }
  return el;
}

/** Call inside the submit tap (before any await). */
export function primeWelcomeVideo() {
  try {
    const v = welcomeVideoEl();
    v.muted = false;
    const p = v.play();
    p?.then(() => {
      if (!shown) {
        v.pause();
        v.currentTime = 0;
      }
    }).catch(() => {});
  } catch {}
}

export function markWelcomeShown() {
  shown = true;
}
