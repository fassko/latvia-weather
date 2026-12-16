import { AbsoluteFill } from "remotion";
import { copyEn, copyLv } from "./copy";
import { ChatReel } from "./reel/ChatReel";
import { DesktopReel } from "./reel/DesktopReel";
import { MapReel } from "./reel/MapReel";
import { MobileReel } from "./reel/MobileReel";
import { ChatScene } from "./scenes/ChatScene";
import { DesktopScene } from "./scenes/DesktopScene";
import { Intro } from "./scenes/Intro";
import { MapScene } from "./scenes/MapScene";
import { MobileScene } from "./scenes/MobileScene";
import { Outro } from "./scenes/Outro";
import { Lang, LangContext, palettes, Variant, VariantContext } from "./theme";

export type SceneName =
  | "intro"
  | "desktop"
  | "map"
  | "mobile"
  | "chat"
  | "outro";

/**
 * One scene, rendered on its own so it can be exported as a portfolio image.
 * Render at a frame where the entrance animations have settled, e.g. 120.
 */
export const Still: React.FC<{
  scene: SceneName;
  lang: Lang;
  variant: Variant;
  reel: boolean;
}> = ({ scene = "desktop", lang = "lv", variant = "dark", reel = false }) => {
  const copy = lang === "en" ? copyEn : copyLv;
  const scenes = reel
    ? {
        intro: <Intro copy={copy} size="reel" />,
        desktop: <DesktopReel copy={copy} />,
        map: <MapReel copy={copy} />,
        mobile: <MobileReel copy={copy} />,
        chat: <ChatReel copy={copy} />,
        outro: <Outro copy={copy} size="reel" />,
      }
    : {
        intro: <Intro copy={copy} />,
        desktop: <DesktopScene copy={copy} />,
        map: <MapScene copy={copy} />,
        mobile: <MobileScene copy={copy} />,
        chat: <ChatScene copy={copy} />,
        outro: <Outro copy={copy} />,
      };

  return (
    <LangContext.Provider value={lang}>
      <VariantContext.Provider value={variant}>
        <AbsoluteFill style={{ backgroundColor: palettes[variant].screenBg }}>
          {scenes[scene]}
        </AbsoluteFill>
      </VariantContext.Provider>
    </LangContext.Provider>
  );
};
