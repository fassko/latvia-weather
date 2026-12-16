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

/** 1080×1920: the assistant answer on the phone, the desktop panel behind. */
export const ChatReel: React.FC<{ copy: Copy }> = ({ copy }) => {
  const frame = useCurrentFrame();
  const { shots, fontFamily } = useVariant();

  return (
    <AbsoluteFill name="ChatReel">
      <Background />
      <AbsoluteFill style={{ fontFamily }}>
        <Caption
          kicker={copy.chat.kicker}
          title={copy.chat.title}
          body={copy.chat.body}
          width={860}
          left={90}
          top={260}
          size="reel"
        />
        <Interactive.Div
          name="LaptopChat"
          style={{
            position: "absolute",
            left: 330,
            top: 860,
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [0, 40], ["60px 0px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Laptop width={720}>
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
            left: 60,
            top: 740,
            opacity: interpolate(frame, [18, 38], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [18, 54], ["-50px 70px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          <Phone width={420}>
            {(screen) => (
              <Screen
                shot={shots.mobileChat}
                screenWidth={screen.width}
                screenHeight={screen.height}
              />
            )}
          </Phone>
        </Interactive.Div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
