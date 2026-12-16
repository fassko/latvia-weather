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

/** The live weather map, on the laptop with the phone version alongside. */
export const MapScene: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="MapScene">
      <Background />
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          fontFamily,
        }}
      >
        <Interactive.Div
          name="Devices"
          style={{
            position: "absolute",
            left: 70,
            top: 96,
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["-100px 0px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            scale: interpolate(frame, [0, 165], [1, 1.04], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.ease),
              output: "perceptual-scale",
            }),
          }}
        >
          <Laptop width={930}>
            {(screen) => (
              <Screen
                shot={shots.desktopMap}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Laptop>
          <Interactive.Div
            name="PhoneInset"
            style={{
              position: "absolute",
              right: -70,
              bottom: -50,
              opacity: interpolate(frame, [22, 44], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(frame, [22, 56], ["0px 60px", "0px 0px"], {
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
        </Interactive.Div>
        <Caption
          kicker={copy.map.kicker}
          title={copy.map.title}
          body={copy.map.body}
          width={560}
          left={1216}
          top={356}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
