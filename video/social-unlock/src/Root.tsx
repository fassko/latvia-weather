import { Composition, Folder } from "remotion";
import tomorrowLatviaJson from "../data/tomorrow-latvia.json";
import tomorrowRigaJson from "../data/tomorrow-riga.json";
import weekendLatviaJson from "../data/weekend-latvia.json";
import weekendRigaJson from "../data/weekend-riga.json";
import "./index.css";
import { sceneSchema, socialSchema } from "./feed";
import { SceneFrame } from "./SceneFrame";
import { SocialUnlock } from "./SocialUnlock";

const reel = {
  fps: 30,
  width: 1080,
  height: 1920,
} as const;

const tomorrowRiga = socialSchema.parse(tomorrowRigaJson);
const tomorrowLatvia = socialSchema.parse(tomorrowLatviaJson);
const weekendRiga = socialSchema.parse(weekendRigaJson);
const weekendLatvia = socialSchema.parse(weekendLatviaJson);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Tomorrow">
        <Composition
          id="TomorrowRiga"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={tomorrowRiga}
          schema={socialSchema}
        />
        <Composition
          id="TomorrowRigaLv"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...tomorrowRiga, lang: "lv" }}
          schema={socialSchema}
        />
        <Composition
          id="TomorrowLatvia"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={tomorrowLatvia}
          schema={socialSchema}
        />
        <Composition
          id="TomorrowLatviaLv"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...tomorrowLatvia, lang: "lv" }}
          schema={socialSchema}
        />
      </Folder>
      <Folder name="Weekend">
        <Composition
          id="WeekendRiga"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={weekendRiga}
          schema={socialSchema}
        />
        <Composition
          id="WeekendRigaLv"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...weekendRiga, lang: "lv" }}
          schema={socialSchema}
        />
        <Composition
          id="WeekendLatvia"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={weekendLatvia}
          schema={socialSchema}
        />
        <Composition
          id="WeekendLatviaLv"
          component={SocialUnlock}
          durationInFrames={390}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...weekendLatvia, lang: "lv" }}
          schema={socialSchema}
        />
      </Folder>
      <Folder name="Scenes">
        <Composition
          id="Hook"
          component={SceneFrame}
          durationInFrames={105}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...tomorrowRiga, scene: "hook" }}
          schema={sceneSchema}
        />
        <Composition
          id="Forecast"
          component={SceneFrame}
          durationInFrames={210}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...tomorrowRiga, scene: "forecast" }}
          schema={sceneSchema}
        />
        <Composition
          id="Outro"
          component={SceneFrame}
          durationInFrames={105}
          fps={reel.fps}
          width={reel.width}
          height={reel.height}
          defaultProps={{ ...tomorrowRiga, scene: "outro" }}
          schema={sceneSchema}
        />
      </Folder>
    </>
  );
};
