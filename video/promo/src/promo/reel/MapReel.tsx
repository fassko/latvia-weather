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
import { Laptop, Phone, Screen } from "../Devices";
import { useVariant } from "../theme";

/** 1080×1920: the map on the laptop, with the phone version in front of it. */
export const MapReel: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="MapReel">
      <Background />
      <AbsoluteFill style={{ fontFamily }}>
        <Caption
          kicker={copy.map.kicker}
          title={copy.map.title}
          body={copy.map.body}
          width={860}
          left={90}
          top={320}
          size="reel"
        />
        <Interactive.Div
          name="Laptop"
          style={{
            position: "absolute",
            left: 30,
            top: 770,
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["-60px 0px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Laptop width={840}>
            {(screen) => (
              <Screen
                shot={shots.desktopMap}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Laptop>
        </Interactive.Div>
        <Interactive.Div
          name="Phone"
          style={{
            position: "absolute",
            left: 700,
            top: 870,
            opacity: interpolate(frame, [22, 44], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [22, 56], ["0px 70px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Phone width={300}>
            {(screen) => (
              <Screen
                shot={shots.mobileMap}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Phone>
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
