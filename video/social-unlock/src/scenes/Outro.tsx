import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { VideoIcon } from "../../../../brand/video-icon";
import { Background } from "../Background";
import { useVariant } from "../theme";
import { useSocial } from "../useSocial";

const rise = Easing.bezier(0.16, 1, 0.3, 1);

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme, fontFamily } = useVariant();
  const { copy } = useSocial();

  return (
    <AbsoluteFill name="Outro">
      <Background />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          fontFamily,
          textAlign: "center",
          paddingBottom: 80,
          paddingLeft: 72,
          paddingRight: 72,
        }}
      >
        <Interactive.Div
          name="Mark"
          style={{
            width: 340,
            height: 340,
            display: "flex",
            scale: interpolate(frame, [0, 24], [0.7, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0, 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <VideoIcon size={340} />
        </Interactive.Div>
        <Interactive.Div
          name="URL"
          style={{
            marginTop: 64,
            color: theme.ink,
            fontSize: 92,
            fontWeight: 800,
            lineHeight: "100px",
            letterSpacing: -2,
            opacity: interpolate(frame, [10, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [10, 32], ["0px 24px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.outroUrl}
        </Interactive.Div>
        <Interactive.Div
          name="Outro title"
          style={{
            marginTop: 36,
            maxWidth: 920,
            color: theme.ink,
            fontSize: 52,
            fontWeight: 700,
            lineHeight: "62px",
            letterSpacing: -0.8,
            opacity: interpolate(frame, [22, 40], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [22, 42], ["0px 20px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.outroTitle}
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
