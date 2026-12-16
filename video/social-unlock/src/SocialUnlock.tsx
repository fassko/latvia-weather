import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";
import { buildCopy } from "./copy";
import { type SocialFeed, feedToDrop } from "./feed";
import { Forecast } from "./scenes/Forecast";
import { Hook } from "./scenes/Hook";
import { Outro } from "./scenes/Outro";
import { VariantContext, palettes } from "./theme";
import { SocialProvider } from "./useSocial";

export type SocialProps = SocialFeed;

/**
 * 105 + 210 + 105 − 2×15 transitions = 390 frames (13s).
 * Inline durations so each scene can be trimmed in the Studio.
 */
export const SocialUnlock: React.FC<SocialProps> = (feed) => {
  const drop = feedToDrop(feed);
  const { lang, variant } = feed;
  const copy = buildCopy(drop, lang);
  const { durationInFrames } = useVideoConfig();

  return (
    <SocialProvider value={{ drop, lang, copy }}>
      <VariantContext.Provider value={variant}>
        <AbsoluteFill style={{ backgroundColor: palettes[variant].screenBg }}>
          <Audio
            src={staticFile("music.wav")}
            durationInFrames={durationInFrames}
            volume={0.55}
          />
          <TransitionSeries>
            <TransitionSeries.Sequence durationInFrames={105} name="Hook">
              <Hook />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={210} name="Forecast">
              <Forecast />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={105} name="Outro">
              <Outro />
            </TransitionSeries.Sequence>
          </TransitionSeries>
        </AbsoluteFill>
      </VariantContext.Provider>
    </SocialProvider>
  );
};
