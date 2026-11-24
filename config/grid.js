import config from "./grid.json";
import placeholders from "./placeholders";

export const activeTemplateName = config.activeTemplate;
export const activeTemplate = config.templates[activeTemplateName];

if (!activeTemplate) {
  throw new Error(placeholders.errors.unknownTemplate(config.activeTemplate));
}
