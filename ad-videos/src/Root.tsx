import React from "react";
import { Composition } from "remotion";
import { DsqAd } from "./DsqAd";
import ad01 from "./specs/ad01.json";

export const Root: React.FC = () => (
  <>
    <Composition id="DSQ-AD01" component={DsqAd} width={1080} height={1920} fps={30}
      durationInFrames={Math.round(ad01.duration * 30)} defaultProps={{ spec: ad01 as any, aroll: "aroll/ad01.mp4", audio: "audio/ad01-mix.wav" }} />
  </>
);
