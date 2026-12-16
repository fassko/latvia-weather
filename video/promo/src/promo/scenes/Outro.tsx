import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { VideoIcon } from "../../../../../brand/video-icon";
import { Background } from "../Background";
import { Copy } from "../copy";
import { useVariant } from "../theme";

const sizes = {
  wide: {
    icon: 140,
    url: 92,
    urlLine: "100px",
    body: 36,
    bodyLine: "44px",
    rule: 420,
  },
  reel: {
    icon: 170,
    url: 72,
    urlLine: "84px",
    body: 34,
    bodyLine: "44px",
    rule: 340,
  },
} as const;

export const Outro: React.FC<{ copy: Copy; size?: keyof typeof sizes }> = ({
  copy,
  size = "wide",
}) => {
  const frame = useCurrentFrame();
  const type = sizes[size];
  const { theme, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="Outro">
      <Background />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          fontFamily,
          textAlign: "center",
        }}
      >
        <Interactive.Div
          name="Icon"
          style={{
            width: type.icon,
            height: type.icon,
            display: "flex",
            opacity: interpolate(frame, [0, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            scale: interpolate(frame, [0, 28], [0.75, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
              output: "perceptual-scale",
            }),
          }}
        >
          <VideoIcon size={type.icon} />
        </Interactive.Div>
        <Interactive.Div
          name="Url"
          style={{
            marginTop: 48,
            color: theme.ink,
            fontSize: type.url,
            fontWeight: 800,
            lineHeight: type.urlLine,
            letterSpacing: -2,
            opacity: interpolate(frame, [10, 30], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [10, 36], ["0px 26px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {copy.outro.url}
        </Interactive.Div>
        <Interactive.Div
          name="Tagline"
          style={{
            marginTop: 24,
            color: theme.inkMuted,
            fontSize: type.body,
            lineHeight: type.bodyLine,
            opacity: interpolate(frame, [22, 42], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {copy.outro.body}
        </Interactive.Div>
        <Interactive.Div
          name="Underline"
          style={{
            marginTop: 54,
            height: 6,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${theme.brand}, ${theme.brandSoft})`,
            width: interpolate(frame, [16, 60], [0, type.rule], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
