import { AbsoluteFill } from "remotion";
import { buildCopy } from "./copy";
import { feedToDrop } from "./feed";
import { Forecast } from "./scenes/Forecast";
import { Hook } from "./scenes/Hook";
import { Outro } from "./scenes/Outro";
import { SocialProps } from "./SocialUnlock";
import { VariantContext, palettes } from "./theme";
import { SocialProvider } from "./useSocial";

export type SceneId = "hook" | "forecast" | "outro";

export const SceneFrame: React.FC<SocialProps & { scene: SceneId }> = ({
  scene,
  ...feed
}) => {
  const drop = feedToDrop(feed);
  const copy = buildCopy(drop, feed.lang);

  return (
    <SocialProvider value={{ drop, lang: feed.lang, copy }}>
      <VariantContext.Provider value={feed.variant}>
        <AbsoluteFill style={{ backgroundColor: palettes[feed.variant].screenBg }}>
          {scene === "hook" ? <Hook /> : null}
          {scene === "forecast" ? <Forecast /> : null}
          {scene === "outro" ? <Outro /> : null}
        </AbsoluteFill>
      </VariantContext.Provider>
    </SocialProvider>
  );
};
