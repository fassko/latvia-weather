import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { Background } from "../Background";
import { useVariant } from "../theme";
import { useSocial } from "../useSocial";

const rise = Easing.bezier(0.16, 1, 0.3, 1);

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme, fontFamily } = useVariant();
  const { copy } = useSocial();

  return (
    <AbsoluteFill name="Hook">
      <Background />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          fontFamily,
          textAlign: "center",
          paddingBottom: 40,
        }}
      >
        <Interactive.Div
          name="Emoji"
          style={{
            marginTop: 0,
            fontSize: 188,
            lineHeight: "210px",
            scale: interpolate(frame, [4, 28], [0.7, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [4, 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {copy.emoji}
        </Interactive.Div>
        <Interactive.Div
          name="Place"
          style={{
            marginTop: 56,
            color: theme.ink,
            fontSize: 128,
            fontWeight: 800,
            lineHeight: "136px",
            letterSpacing: -2,
            opacity: interpolate(frame, [12, 30], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [12, 34], ["0px 28px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.place}
        </Interactive.Div>
        <Interactive.Div
          name="When"
          style={{
            marginTop: 36,
            color: theme.inkMuted,
            fontSize: 52,
            fontWeight: 400,
            lineHeight: "60px",
            opacity: interpolate(frame, [18, 36], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.when}
        </Interactive.Div>
        <Interactive.Div
          name="Temperature"
          style={{
            marginTop: 72,
            color: theme.ink,
            fontSize: 280,
            fontWeight: 800,
            lineHeight: "280px",
            letterSpacing: -6,
            opacity: interpolate(frame, [24, 44], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
            translate: interpolate(frame, [24, 48], ["0px 36px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.temp}
        </Interactive.Div>
        <Interactive.Div
          name="Hook detail"
          style={{
            marginTop: 48,
            color: theme.inkMuted,
            fontSize: 46,
            fontWeight: 400,
            lineHeight: "54px",
            opacity: interpolate(frame, [34, 52], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: rise,
            }),
          }}
        >
          {copy.hookSub}
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
