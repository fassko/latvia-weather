import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile } from "remotion";
import { copyEn, copyLv } from "../copy";
import { PROMO_DURATION } from "../Promo";
import { Intro } from "../scenes/Intro";
import { Outro } from "../scenes/Outro";
import { Lang, LangContext, palettes, Variant, VariantContext } from "../theme";
import { ChatReel } from "./ChatReel";
import { DesktopReel } from "./DesktopReel";
import { MapReel } from "./MapReel";
import { MobileReel } from "./MobileReel";

/** Same story and timing as the 16:9 cut, laid out for a 1080×1920 reel. */
export const PromoReel: React.FC<{ lang: Lang; variant: Variant }> = ({
  lang = "lv",
  variant = "dark",
}) => {
  const copy = lang === "en" ? copyEn : copyLv;

  return (
    <LangContext.Provider value={lang}>
      <VariantContext.Provider value={variant}>
        <AbsoluteFill style={{ backgroundColor: palettes[variant].screenBg }}>
          <Audio
            src={staticFile("music.wav")}
            durationInFrames={PROMO_DURATION}
            volume={0.55}
          />
          <TransitionSeries>
            <TransitionSeries.Sequence durationInFrames={105} name="Intro">
              <Intro copy={copy} size="reel" />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={180} name="Desktop">
              <DesktopReel copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={165} name="Map">
              <MapReel copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={180} name="Mobile">
              <MobileReel copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={165} name="Chat">
              <ChatReel copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={105} name="Outro">
              <Outro copy={copy} size="reel" />
            </TransitionSeries.Sequence>
          </TransitionSeries>
        </AbsoluteFill>
      </VariantContext.Provider>
    </LangContext.Provider>
  );
};
