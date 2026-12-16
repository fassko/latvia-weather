import { Composition, Folder } from "remotion";
import "./index.css";
import { copyLv } from "./promo/copy";
import { Promo, PROMO_DURATION } from "./promo/Promo";
import { PromoReel } from "./promo/reel/PromoReel";
import { Mockup } from "./promo/Mockup";
import { Still } from "./promo/Still";
import { ChatScene } from "./promo/scenes/ChatScene";
import { DesktopScene } from "./promo/scenes/DesktopScene";
import { Intro } from "./promo/scenes/Intro";
import { MapScene } from "./promo/scenes/MapScene";
import { MobileScene } from "./promo/scenes/MobileScene";
import { Outro } from "./promo/scenes/Outro";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Promo"
        component={Promo}
        durationInFrames={PROMO_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "lv" as const, variant: "dark" as const }}
      />
      <Composition
        id="PromoEn"
        component={Promo}
        durationInFrames={PROMO_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "en" as const, variant: "dark" as const }}
      />
      <Composition
        id="PromoLight"
        component={Promo}
        durationInFrames={PROMO_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "lv" as const, variant: "light" as const }}
      />
      <Composition
        id="PromoEnLight"
        component={Promo}
        durationInFrames={PROMO_DURATION}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ lang: "en" as const, variant: "light" as const }}
      />
      <Folder name="Reel">
        <Composition
          id="PromoReel"
          component={PromoReel}
          durationInFrames={PROMO_DURATION}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "lv" as const, variant: "dark" as const }}
        />
        <Composition
          id="PromoReelEn"
          component={PromoReel}
          durationInFrames={PROMO_DURATION}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "en" as const, variant: "dark" as const }}
        />
        <Composition
          id="PromoReelLight"
          component={PromoReel}
          durationInFrames={PROMO_DURATION}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "lv" as const, variant: "light" as const }}
        />
        <Composition
          id="PromoReelEnLight"
          component={PromoReel}
          durationInFrames={PROMO_DURATION}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ lang: "en" as const, variant: "light" as const }}
        />
      </Folder>
      <Folder name="Stills">
        {/* Portfolio images — pick scene/copy/variant via --props. */}
        <Composition
          id="Still"
          component={Still}
          durationInFrames={200}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            scene: "desktop" as const,
            lang: "lv" as const,
            variant: "dark" as const,
            reel: false,
          }}
        />
        <Composition
          id="StillReel"
          component={Still}
          durationInFrames={200}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            scene: "desktop" as const,
            lang: "lv" as const,
            variant: "dark" as const,
            reel: true,
          }}
        />
      </Folder>
      <Folder name="Mockups">
        {/* Devices only — portfolio assets. Pick page/lang/theme via --props. */}
        <Composition
          id="Mockup"
          component={Mockup}
          durationInFrames={200}
          fps={30}
          width={2400}
          height={1600}
          defaultProps={{
            page: "map" as const,
            lang: "lv" as const,
            variant: "dark" as const,
            background: "gradient" as const,
          }}
        />
      </Folder>
      <Folder name="Scenes">
        <Composition
          id="Intro"
          component={Intro}
          durationInFrames={105}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
        <Composition
          id="DesktopScene"
          component={DesktopScene}
          durationInFrames={180}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
        <Composition
          id="MapScene"
          component={MapScene}
          durationInFrames={165}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
        <Composition
          id="MobileScene"
          component={MobileScene}
          durationInFrames={180}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
        <Composition
          id="ChatScene"
          component={ChatScene}
          durationInFrames={165}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
        <Composition
          id="Outro"
          component={Outro}
          durationInFrames={105}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ copy: copyLv }}
        />
      </Folder>
    </>
  );
};
