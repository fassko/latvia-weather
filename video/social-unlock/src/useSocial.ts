import { createContext, useContext } from "react";
import { SocialCopy } from "./copy";
import { Lang, SocialDrop } from "./drop";

export type SocialValue = {
  drop: SocialDrop;
  lang: Lang;
  copy: SocialCopy;
};

const SocialContext = createContext<SocialValue | null>(null);

export const SocialProvider = SocialContext.Provider;

export const useSocial = () => {
  const value = useContext(SocialContext);
  if (!value) {
    throw new Error("useSocial must be used inside SocialUnlock");
  }
  return value;
};
