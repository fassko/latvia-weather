import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile } from "remotion";
import { copyEn, copyLv } from "./copy";
import { Lang, LangContext, palettes, Variant, VariantContext } from "./theme";
import { ChatScene } from "./scenes/ChatScene";
import { DesktopScene } from "./scenes/DesktopScene";
import { Intro } from "./scenes/Intro";
import { MapScene } from "./scenes/MapScene";
import { MobileScene } from "./scenes/MobileScene";
import { Outro } from "./scenes/Outro";

export type PromoProps = { lang: Lang; variant: Variant };

export const PROMO_DURATION = 825;

export const Promo: React.FC<PromoProps> = ({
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
              <Intro copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={180} name="Desktop">
              <DesktopScene copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={165} name="Map">
              <MapScene copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={180} name="Mobile">
              <MobileScene copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={165} name="Chat">
              <ChatScene copy={copy} />
            </TransitionSeries.Sequence>
            <TransitionSeries.Transition
              presentation={fade()}
              timing={linearTiming({ durationInFrames: 15 })}
            />
            <TransitionSeries.Sequence durationInFrames={105} name="Outro">
              <Outro copy={copy} />
            </TransitionSeries.Sequence>
          </TransitionSeries>
        </AbsoluteFill>
      </VariantContext.Provider>
    </LangContext.Provider>
  );
};
