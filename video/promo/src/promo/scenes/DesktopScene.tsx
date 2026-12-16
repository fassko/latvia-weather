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
import { Laptop, Screen } from "../Devices";
import { useVariant } from "../theme";

/** The full desktop page, slowly scrolling inside a MacBook. */
export const DesktopScene: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="DesktopScene">
      <Background />
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          fontFamily,
        }}
      >
        <Caption
          kicker={copy.desktop.kicker}
          title={copy.desktop.title}
          body={copy.desktop.body}
          left={120}
          top={356}
        />
        <Interactive.Div
          name="Laptop"
          style={{
            position: "absolute",
            left: 760,
            top: 0,
            width: 1160,
            height: 1080,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["120px 0px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            scale: interpolate(frame, [0, 180], [1, 1.05], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.ease),
              output: "perceptual-scale",
            }),
          }}
        >
          <Laptop width={1030}>
            {(screen) => (
              <Screen
                shot={shots.desktopHome}
                screenWidth={screen.width}
                screenHeight={screen.height}
                from={0}
                to={0.55}
                startFrame={20}
                endFrame={180}
              />
            )}
          </Laptop>
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
