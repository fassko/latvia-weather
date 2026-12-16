import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { useVariant } from "./theme";

/** Whole-pixel type scales — one for the 16:9 cut, a larger one for the reel. */
const sizes = {
  wide: {
    kicker: 26,
    kickerLine: "30px",
    title: 76,
    titleLine: "82px",
    body: 34,
    bodyLine: "50px",
  },
  reel: {
    kicker: 30,
    kickerLine: "34px",
    title: 92,
    titleLine: "100px",
    body: 40,
    bodyLine: "58px",
  },
} as const;

export type CaptionSize = keyof typeof sizes;

/**
 * `left` / `top` are absolute and must stay whole numbers: text laid out on a
 * half pixel gets rounded differently from frame to frame, which reads as
 * shivering in the encoded video.
 */
export const Caption: React.FC<{
  kicker: string;
  title: string;
  body: string;
  width?: number;
  left: number;
  top: number;
  size?: CaptionSize;
}> = ({ kicker, title, body, width = 620, left, top, size = "wide" }) => {
  const frame = useCurrentFrame();
  const { theme, fontFamily } = useVariant();
  const type = sizes[size];

  return (
    <div style={{ position: "absolute", left, top, width, fontFamily }}>
      <Interactive.Div
        name="Kicker"
        style={{
          display: "inline-block",
          padding: "10px 22px",
          borderRadius: 999,
          border: `1px solid ${theme.kickerBorder}`,
          background: theme.kickerBg,
          color: theme.kickerInk,
          fontSize: type.kicker,
          fontWeight: 600,
          lineHeight: type.kickerLine,
          letterSpacing: 2,
          textTransform: "uppercase",
          opacity: interpolate(frame, [4, 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [4, 22], ["0px 24px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        {kicker}
      </Interactive.Div>
      <Interactive.Div
        name="Title"
        style={{
          marginTop: 28,
          color: theme.ink,
          fontSize: type.title,
          fontWeight: 800,
          // Integer line heights only: fractional ones land text on half pixels,
          // which the renderer rounds differently frame to frame (shivering).
          lineHeight: type.titleLine,
          letterSpacing: -1.5,
          opacity: interpolate(frame, [10, 26], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [10, 32], ["0px 34px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        {title}
      </Interactive.Div>
      <Interactive.Div
        name="Body"
        style={{
          marginTop: 26,
          color: theme.inkMuted,
          fontSize: type.body,
          fontWeight: 400,
          lineHeight: type.bodyLine,
          opacity: interpolate(frame, [18, 34], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(frame, [18, 40], ["0px 28px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        {body}
      </Interactive.Div>
    </div>
  );
};
