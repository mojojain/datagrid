import config from "./grid.json";
import placeholders from "./placeholders";

export const activeTemplate = config.templates[config.activeTemplate];

if (!activeTemplate) {
  throw new Error(placeholders.errors.unknownTemplate(config.activeTemplate));
}
