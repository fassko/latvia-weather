import { AbsoluteFill } from "remotion";
import { Laptop, Phone, Screen } from "./Devices";
import {
  Lang,
  LangContext,
  palettes,
  useVariant,
  Variant,
  VariantContext,
} from "./theme";

export type MockupPage = "home" | "map" | "chat";

/**
 * Devices only, no copy — the asset to drop into a portfolio or a case study.
 * `background: "none"` renders a transparent PNG so it can sit on any canvas.
 */
export const Mockup: React.FC<{
  page: MockupPage;
  lang: Lang;
  variant: Variant;
  background: "gradient" | "none";
}> = ({
  page = "map",
  lang = "lv",
  variant = "dark",
  background = "gradient",
}) => {
  return (
    <LangContext.Provider value={lang}>
      <VariantContext.Provider value={variant}>
        <MockupInner page={page} background={background} />
      </VariantContext.Provider>
    </LangContext.Provider>
  );
};

const MockupInner: React.FC<{
  page: MockupPage;
  background: "gradient" | "none";
}> = ({ page, background }) => {
  const { shots, variant } = useVariant();

  const desktop = {
    home: shots.desktopHome,
    map: shots.desktopMap,
    chat: shots.desktopChat,
  }[page];
  const mobile = {
    home: shots.mobileHome,
    map: shots.mobileMap,
    chat: shots.mobileChat,
  }[page];

  return (
    <AbsoluteFill
      name="Mockup"
      style={
        background === "gradient"
          ? {
              background:
                variant === "light"
                  ? "linear-gradient(150deg, #f4f7fd 0%, #e8eefb 55%, #dde7f7 100%)"
                  : palettes.dark.gradient,
            }
          : undefined
      }
    >
      <div style={{ position: "absolute", left: 180, top: 250 }}>
        <Laptop width={1520}>
          {(screen) => (
            <Screen
              shot={desktop}
              screenWidth={screen.width}
              screenHeight={screen.height}
            />
          )}
        </Laptop>
      </div>
      <div style={{ position: "absolute", left: 1620, top: 360 }}>
        <Phone width={480}>
          {(screen) => (
            <Screen
              shot={mobile}
              screenWidth={screen.width}
              screenHeight={screen.height}
            />
          )}
        </Phone>
      </div>
    </AbsoluteFill>
  );
};
