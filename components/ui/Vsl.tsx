"use client";
import { useState } from "react";
import { YouTube } from "./YouTube";
import { Ph } from "./Ph";
import { track } from "@/lib/tracking";
import { site } from "@/content/site";

const LANGS = [
  { k: "ur", label: "Urdu" },
  { k: "en", label: "English" },
] as const;

/** Main GCE VSL with an Urdu / English switch. Sources live in content/site.ts → videos.vsl. */
export function Vsl({
  variant = "plain",
  title,
  eyebrow,
  headline,
  label,
}: {
  variant?: "plain" | "vsl";
  title?: string;
  eyebrow?: string;
  headline?: React.ReactNode;
  label?: string;
}) {
  const v = site.videos.vsl;
  const [lang, setLang] = useState<"ur" | "en">(v.defaultLang);
  const src = v.sources[lang];
  const hasBoth = LANGS.every((l) => v.sources[l.k].youtubeId || v.sources[l.k].mp4);
  const missing = !src.youtubeId && !src.mp4;

  return (
    <div className="vsl-wrap">
      {hasBoth && (
        <div className="vsl-lang" role="group" aria-label="Video language">
          {LANGS.map((l) => (
            <button
              key={l.k}
              type="button"
              aria-pressed={lang === l.k}
              className={lang === l.k ? "on" : ""}
              onClick={() => {
                setLang(l.k);
                track("vsl_language", { language: l.k });
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
      <YouTube
        key={lang}
        variant={variant}
        id={src.youtubeId}
        mp4={src.mp4}
        title={`${title ?? v.title} (${lang === "ur" ? "Urdu" : "English"})`}
        poster="/img/site/vsl-poster.webp"
        eyebrow={eyebrow}
        headline={headline}
        label={missing ? undefined : label}
      />
      {missing && <Ph>VSL not hosted yet · add youtubeId or mp4 URL for &quot;{lang}&quot; in content/site.ts → videos.vsl.sources</Ph>}
    </div>
  );
}
