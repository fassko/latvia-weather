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

/** Two phones: the forecast scrolling, and the map behind it. */
export const MobileScene: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="MobileScene">
      <Background />
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          fontFamily,
        }}
      >
        <Caption
          kicker={copy.mobile.kicker}
          title={copy.mobile.title}
          body={copy.mobile.body}
          width={600}
          left={130}
          top={356}
        />
        <div
          style={{
            position: "absolute",
            left: 740,
            top: 0,
            width: 1180,
            height: 1080,
          }}
        >
          <Interactive.Div
            name="PhoneBack"
            style={{
              position: "absolute",
              left: 60,
              top: 210,
              rotate: "-7deg",
              opacity: interpolate(frame, [16, 40], [0, 0.95], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(
                frame,
                [16, 52],
                ["-60px 40px", "0px 0px"],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                },
              ),
            }}
          >
            <Phone width={330}>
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
              left: 640,
              top: 210,
              rotate: "7deg",
              opacity: interpolate(frame, [26, 50], [0, 0.95], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(
                frame,
                [26, 62],
                ["50px 40px", "0px 0px"],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                },
              ),
            }}
          >
            <Phone width={330}>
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
              left: 330,
              top: 95,
              opacity: interpolate(frame, [0, 18], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(frame, [0, 40], ["0px 80px", "0px 0px"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              }),
            }}
          >
            <Phone width={420}>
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
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
