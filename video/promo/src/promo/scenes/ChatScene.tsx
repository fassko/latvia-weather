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

/** The weather assistant answering a real question, on both devices. */
export const ChatScene: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="ChatScene">
      <Background />
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          fontFamily,
        }}
      >
        <Caption
          kicker={copy.chat.kicker}
          title={copy.chat.title}
          body={copy.chat.body}
          width={560}
          left={120}
          top={332}
        />
        <div
          style={{
            position: "absolute",
            left: 700,
            top: 0,
            width: 1220,
            height: 1080,
          }}
        >
          <Interactive.Div
            name="LaptopChat"
            style={{
              position: "absolute",
              left: 175,
              top: 195,
              opacity: interpolate(frame, [0, 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(frame, [0, 40], ["80px 0px", "0px 0px"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              }),
            }}
          >
            <Laptop width={980}>
              {(screen) => (
                <Screen
                  shot={shots.desktopChat}
                  screenWidth={screen.width}
                  screenHeight={screen.height}
                />
              )}
            </Laptop>
          </Interactive.Div>
          <Interactive.Div
            name="PhoneChat"
            style={{
              position: "absolute",
              left: -20,
              top: 130,
              opacity: interpolate(frame, [18, 38], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              translate: interpolate(
                frame,
                [18, 54],
                ["-60px 70px", "0px 0px"],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                },
              ),
            }}
          >
            <Phone width={390}>
              {(screen) => (
                <Screen
                  shot={shots.mobileChat}
                  screenWidth={screen.width}
                  screenHeight={screen.height}
                />
              )}
            </Phone>
          </Interactive.Div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
