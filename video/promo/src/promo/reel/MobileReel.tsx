import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { Background } from "../Background";
import { Caption } from "../Caption";
import { Copy } from "../copy";
import { Phone, Screen } from "../Devices";
import { useVariant } from "../theme";

/** 1080×1920: the phone the reel is actually watched on, front and centre. */
export const MobileReel: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="MobileReel">
      <Background />
      <AbsoluteFill style={{ fontFamily }}>
        <Caption
          kicker={copy.mobile.kicker}
          title={copy.mobile.title}
          body={copy.mobile.body}
          width={860}
          left={90}
          top={300}
          size="reel"
        />
        <Interactive.Div
          name="PhoneBack"
          style={{
            position: "absolute",
            left: 90,
            top: 900,
            rotate: "-8deg",
            opacity: interpolate(frame, [16, 40], [0, 0.95], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [16, 52], ["-50px 40px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Phone width={320}>
            {(screen) => (
              <Screen
                shot={shots.mobileMap}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Phone>
        </Interactive.Div>
        <Interactive.Div
          name="PhoneRight"
          style={{
            position: "absolute",
            left: 690,
            top: 900,
            rotate: "8deg",
            opacity: interpolate(frame, [26, 50], [0, 0.95], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [26, 62], ["50px 40px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Phone width={320}>
            {(screen) => (
              <Screen
                shot={shots.mobileChat}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Phone>
        </Interactive.Div>
        <Interactive.Div
          name="PhoneFront"
          style={{
            position: "absolute",
            left: 360,
            top: 760,
            opacity: interpolate(frame, [0, 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["0px 90px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Phone width={400}>
            {(screen) => (
              <Screen
                shot={shots.mobileHome}
                screenWidth={screen.width}
                screenHeight={screen.height}
                from={0}
                to={0.62}
                startFrame={20}
                endFrame={180}
              />
            )}
          </Phone>
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
