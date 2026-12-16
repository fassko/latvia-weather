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
    icon: 190,
    title: 104,
    titleLine: "112px",
    sub: 40,
    subLine: "48px",
    maxWidth: 1500,
  },
  reel: {
    icon: 230,
    title: 92,
    titleLine: "104px",
    sub: 40,
    subLine: "50px",
    maxWidth: 900,
  },
} as const;

export const Intro: React.FC<{ copy: Copy; size?: keyof typeof sizes }> = ({
  copy,
  size = "wide",
}) => {
  const frame = useCurrentFrame();
  const type = sizes[size];
  const { theme, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="Intro">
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
            scale: interpolate(frame, [0, 30], [0.6, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 105], ["0px 6px", "0px -6px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.ease),
            }),
          }}
        >
          <VideoIcon size={type.icon} />
        </Interactive.Div>
        <Interactive.Div
          name="Title"
          style={{
            marginTop: 56,
            color: theme.ink,
            fontSize: type.title,
            fontWeight: 800,
            lineHeight: type.titleLine,
            maxWidth: type.maxWidth,
            letterSpacing: -2.5,
            opacity: interpolate(frame, [14, 34], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [14, 40], ["0px 30px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {copy.intro.title}
        </Interactive.Div>
        <Interactive.Div
          name="Subtitle"
          style={{
            marginTop: 26,
            color: theme.inkMuted,
            fontSize: type.sub,
            fontWeight: 400,
            lineHeight: type.subLine,
            maxWidth: type.maxWidth,
            opacity: interpolate(frame, [26, 46], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [26, 52], ["0px 24px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          {copy.intro.subtitle}
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
