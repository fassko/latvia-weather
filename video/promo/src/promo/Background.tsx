import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { useVariant } from "./theme";

/**
 * Shared backdrop for every scene: a soft gradient with two slowly drifting
 * light blooms, so cuts between scenes feel like one continuous space.
 */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { theme } = useVariant();

  return (
    <AbsoluteFill name="Background" style={{ background: theme.gradient }}>
      <AbsoluteFill
        name="BloomLeft"
        style={{
          background: theme.bloomA,
          translate: interpolate(frame, [0, 900], ["-40px 0px", "80px 60px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.inOut(Easing.ease),
          }),
        }}
      />
      <AbsoluteFill
        name="BloomRight"
        style={{
          background: theme.bloomB,
          translate: interpolate(
            frame,
            [0, 900],
            ["60px 40px", "-60px -50px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.ease),
            },
          ),
        }}
      />
      {/*
        No fine-grained texture overlay here on purpose: 1px patterns make the
        H.264 encoder chase noise every frame, which reads as shivering text.
      */}
    </AbsoluteFill>
  );
};
