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

/** 1080×1920: caption on top, the laptop scrolling below it. */
export const DesktopReel: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="DesktopReel">
      <Background />
      <AbsoluteFill style={{ fontFamily }}>
        <Caption
          kicker={copy.desktop.kicker}
          title={copy.desktop.title}
          body={copy.desktop.body}
          width={860}
          left={90}
          top={350}
          size="reel"
        />
        <Interactive.Div
          name="Laptop"
          style={{
            position: "absolute",
            left: 40,
            top: 850,
            width: 1000,
            display: "flex",
            justifyContent: "center",
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["0px 80px", "0px 0px"], {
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
          <Laptop width={940}>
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
