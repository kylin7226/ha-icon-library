import { CARD_TYPE, CARD_VERSION } from "./const";
import { IconLibraryCard, IconLibraryEditor } from "./card";
import { IconLibraryPanel } from "./panel";
import { registerIconSet } from "./iconset";

export { IconLibraryCard, IconLibraryEditor, IconLibraryPanel };

// Same capability as custom-brand-icons: register the "pk" icon set so
// <ha-icon icon="pk:<model>"> works everywhere and the native icon picker
// lists/searches all icons.
registerIconSet();

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c && c.type === CARD_TYPE)) {
  window.customCards.push({
    type: CARD_TYPE,
    name: "Icon Library Icon",
    description:
      "Shows an icon from the icon library by key/model (SVG first, PNG fallback) with on-demand loading and caching.",
    preview: true,
    documentationURL: "https://github.com/kylin7226/ha-icon-library",
  });
}

// eslint-disable-next-line no-console
console.info(
  `%c ICON-LIBRARY %c v${CARD_VERSION} `,
  "color:#fff;background:#ff6900;font-weight:600;border-radius:3px 0 0 3px;padding:2px 4px",
  "color:#ff6900;background:#fff;font-weight:600;border-radius:0 3px 3px 0;padding:2px 4px"
);
