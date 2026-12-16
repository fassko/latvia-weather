import React from "react";
import {
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Shot, useVariant } from "./theme";

/**
 * A screenshot inside a device screen. If the image is taller than the screen,
 * it slowly scrolls from `from` to `to` (0 = top, 1 = bottom of the page).
 */
export const Screen: React.FC<{
  shot: Shot;
  screenWidth: number;
  screenHeight: number;
  from?: number;
  to?: number;
  startFrame?: number;
  endFrame?: number;
}> = ({
  shot,
  screenWidth,
  screenHeight,
  from = 0,
  to = 0,
  startFrame = 0,
  endFrame = 150,
}) => {
  const frame = useCurrentFrame();
  const { theme } = useVariant();
  const imageHeight = (screenWidth * shot.height) / shot.width;
  const overflow = Math.max(0, imageHeight - screenHeight);

  return (
    <div
      style={{
        width: screenWidth,
        height: screenHeight,
        overflow: "hidden",
        position: "relative",
        backgroundColor: theme.screenBg,
      }}
    >
      <Img
        src={staticFile(shot.src)}
        style={{
          width: screenWidth,
          height: imageHeight,
          display: "block",
          translate: interpolate(
            frame,
            [startFrame, endFrame],
            [`0px ${-overflow * from}px`, `0px ${-overflow * to}px`],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.inOut(Easing.ease),
            },
          ),
        }}
      />
    </div>
  );
};

/** MacBook-style laptop. `width` is the width of the lid. */
export const Laptop: React.FC<{
  width: number;
  children: (screen: { width: number; height: number }) => React.ReactNode;
}> = ({ width, children }) => {
  const bezel = width * 0.011;
  const screenWidth = width - bezel * 2;
  const screenHeight = (screenWidth * 900) / 1440;

  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      <div
        style={{
          padding: bezel,
          paddingBottom: bezel * 2.6,
          borderRadius: width * 0.018,
          background:
            "linear-gradient(160deg, #4c525c 0%, #23272e 40%, #14171c 100%)",
          boxShadow:
            "0 60px 120px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        <div
          style={{
            width: bezel * 1.6,
            height: bezel * 1.6,
            borderRadius: "50%",
            background: "#0b0d11",
            margin: `0 auto ${bezel * 0.6}px`,
          }}
        />
        <div
          style={{
            borderRadius: width * 0.008,
            overflow: "hidden",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)",
          }}
        >
          {children({ width: screenWidth, height: screenHeight })}
        </div>
      </div>
      <div
        style={{
          width: width * 1.09,
          height: width * 0.016,
          borderRadius: `0 0 ${width * 0.012}px ${width * 0.012}px`,
          background:
            "linear-gradient(180deg, #b9bec7 0%, #7f858f 60%, #4d525a 100%)",
          boxShadow: "0 30px 60px rgba(0,0,0,0.5)",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 0,
            translate: "-50% 0",
            width: width * 0.14,
            height: width * 0.006,
            borderRadius: `0 0 ${width * 0.006}px ${width * 0.006}px`,
            background: "rgba(0,0,0,0.35)",
          }}
        />
      </div>
    </div>
  );
};

/** iPhone-style handset. `width` is the width of the body. */
export const Phone: React.FC<{
  width: number;
  children: (screen: { width: number; height: number }) => React.ReactNode;
}> = ({ width, children }) => {
  const { theme } = useVariant();
  const bezel = width * 0.032;
  const screenWidth = width - bezel * 2;
  const screenHeight = (screenWidth * 852) / 393;
  // The screenshots contain no iOS status bar, so we reserve a strip for it and
  // put the dynamic island there instead of on top of the page content.
  const statusHeight = screenWidth * 0.135;

  return (
    <div
      style={{
        padding: bezel,
        borderRadius: width * 0.155,
        background:
          "linear-gradient(150deg, #6a7078 0%, #2b2f36 30%, #101318 100%)",
        boxShadow:
          "0 50px 110px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.25)",
        position: "relative",
      }}
    >
      <div
        style={{
          borderRadius: width * 0.125,
          overflow: "hidden",
          position: "relative",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)",
        }}
      >
        <div
          style={{
            height: statusHeight,
            background: theme.screenBg,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: statusHeight * 0.2,
              left: "50%",
              translate: "-50% 0",
              width: width * 0.28,
              height: width * 0.082,
              borderRadius: width * 0.05,
              background: "#05070b",
            }}
          />
        </div>
        {children({ width: screenWidth, height: screenHeight - statusHeight })}
      </div>
    </div>
  );
};
