import React from "react";
import { Composition } from "remotion";
import { DsqAd } from "./DsqAd";
import { SPECS } from "./specs/all";

export const Root: React.FC = () => (
  <>
    {SPECS.map(({ id, spec }) => (
      <Composition key={id} id={id} component={DsqAd} width={1080} height={1920} fps={30}
        durationInFrames={Math.round(spec.duration * 30)}
        defaultProps={{ spec, aroll: id === "DSQ-AD01" ? "aroll/ad01.mp4" : `aroll/${id}.mp4`, audio: id === "DSQ-AD01" ? "audio/ad01-mix.wav" : `audio/${id}-mix.wav` }} />
    ))}
  </>
);
