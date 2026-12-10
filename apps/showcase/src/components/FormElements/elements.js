import { connectedFields } from "@/components/FormsPlayground/examples";

function control(id, title, definition, description) {
  return { id, title, description, properties: { [id]: { title, required: true, width: 12, ...definition } } };
}

const cityContext = {
  country: { ...connectedFields.country, hidden: true, default: "IN" },
  state: { ...connectedFields.state, hidden: true, default: "IN-KA" },
};

export const formElements = [
  control("text", "Text", { type: "string", minLength: 2, placeholder: "Enter some text" }),
  control("textarea", "Textarea", { type: "string", widget: "textarea", rows: 4, minLength: 10, maxLength: 500 }),
  control("email", "Email", { type: "string", format: "email", autocomplete: "email", placeholder: "you@example.com" }),
  control("url", "URL", { type: "string", format: "uri", placeholder: "https://example.com" }),
  control("password", "Password", { type: "string", widget: "password", minLength: 15, autocomplete: "new-password" },
    "Values are redacted in the preview."),
  control("number", "Number", { type: "number", minimum: 0, maximum: 100, multipleOf: 0.5 }),
  control("integer", "Integer", { type: "integer", minimum: 1, maximum: 100 }),
  control("range", "Range", { type: "number", widget: "range", minimum: 0, maximum: 100, multipleOf: 5, default: 50 }),
  control("select", "Select", { type: "string", enum: ["Small", "Medium", "Large"], placeholder: "Choose a size" }),
  control("radio", "Radio group", { type: "string", widget: "radio", enum: ["Small", "Medium", "Large"], inline: true }),
  control("checkbox", "Checkbox", { type: "boolean", default: false },
    "A required boolean may be false. Use const: true when an agreement must be checked."),
  control("agreement", "Required agreement", { type: "boolean", const: true, default: false }),
  control("multiselect", "Multi-select", {
    type: "array", uniqueItems: true, minItems: 1, widget: "select",
    items: { type: "string", enum: ["Grid", "Charts", "Forms"] },
  }, "Open the dropdown and check multiple options. No modifier keys are needed."),
  control("checkboxes", "Checkbox group", {
    type: "array", uniqueItems: true, minItems: 1, widget: "checkboxes",
    items: { type: "string", enum: ["Grid", "Charts", "Forms"] },
  }),
  control("date", "Date", { type: "string", format: "date" }),
  control("time", "Time", { type: "string", inputType: "time", pattern: "^([01][0-9]|2[0-3]):[0-5][0-9]$" }),
  control("datetime", "Date and time", { type: "string", format: "date-time" }),
  control("color", "Color", { type: "string", widget: "color", default: "#6366f1", pattern: "^#[0-9a-fA-F]{6}$" }),
  control("phone", "Phone with country code", { type: "string", widget: "phone", defaultCountry: "IN", leadingIcon: "phone" }),
  control("identifier", "Grouped identifier", {
    type: "string", widget: "identifier", mask: "#### #### ####", maskOnBlur: true, visibleDigits: 4, sensitive: true,
  }, "Use dummy digits only. This formats a number; it does not verify Aadhaar or identity."),
  control("measurement", "Amount with unit", {
    type: "object", widget: "measurement", units: ["px", "cm", "m"], defaultUnit: "cm",
    properties: { value: { type: "number", minimum: 0 }, unit: { type: "string" } },
  }, "Changing the unit does not convert or change the amount."),
  control("readonly", "Read-only", { type: "string", default: "Read-only sample", readOnly: true }),
  control("disabled", "Disabled", { type: "string", default: "Disabled sample", disabled: true }),
  control("hidden", "Hidden", { type: "string", default: "demo-only", hidden: true },
    "There is no visible input. Validate to inspect the nonsensitive demo value."),
  control("icons", "Inside icons", { type: "string", leadingIcon: "mail", trailingIcon: "search", placeholder: "Start/end adornments" }),
  control("json-options", "JSON dropdown options", {
    type: "string", dataSource: { items: [
      { value: "draft", label: "Draft" }, { value: "published", label: "Published" },
    ] },
  }),
  control("api-options", "API dropdown options", { type: "string", dataSource: { name: "countries" } }),
  {
    id: "dependent-options", title: "Dependent dropdowns", description: "Changing country clears and reloads state.",
    properties: { country: connectedFields.country, state: connectedFields.state },
  },
  {
    id: "api-autocomplete", title: "API autocomplete: selected ID",
    description: "Sample Karnataka cities. The value is an ID, separate from the displayed label.",
    properties: { ...cityContext, city: { ...connectedFields.city, required: true } },
  },
  {
    id: "text-autocomplete", title: "API autocomplete: free text",
    description: "Select a city suggestion or keep your own text.",
    properties: { ...cityContext, cityText: {
      ...connectedFields.city, title: "City text", required: true, freeText: true,
    } },
  },
  control("username", "Asynchronous username check", connectedFields.username,
    "Try admin to see the sample API rejection. This is not an account-registration service."),
  {
    id: "matching", title: "Password confirmation",
    properties: {
      password: { type: "string", title: "Password", widget: "password", required: true, minLength: 15, width: 6 },
      confirmation: { type: "string", title: "Confirm password", widget: "password", required: true,
        matchesField: "/password", width: 6, submit: false },
    },
  },
  {
    id: "conditional", title: "Conditional visibility and required fields",
    properties: {
      kind: { type: "string", title: "Account type", enum: ["personal", "business"], default: "personal", width: 12 },
      company: { type: "string", title: "Company", minLength: 1, pattern: "\\S", width: 12,
        visibleWhen: { field: "/kind", operator: "equals", value: "business" },
        requiredWhen: { field: "/kind", operator: "equals", value: "business" } },
    },
  },
  {
    id: "section", title: "Nested section",
    properties: { contact: {
      type: "object", title: "Contact", required: true, width: 12,
      properties: {
        firstName: { type: "string", title: "First name", required: true, minLength: 1, width: 6 },
        lastName: { type: "string", title: "Last name", required: true, minLength: 1, width: 6 },
      },
    } },
  },
  {
    id: "repeater", title: "Repeatable object list",
    properties: { items: {
      type: "array", title: "Items", required: true, minItems: 1, maxItems: 5, copyable: true, width: 12,
      items: {
        type: "object", properties: {
          name: { type: "string", title: "Name", required: true, minLength: 1, width: 8 },
          quantity: { type: "integer", title: "Quantity", minimum: 1, default: 1, required: true, width: 4 },
        },
      },
    } },
  },
  control("custom", "Registered custom widget", {
    type: "integer", widget: "ScoreWidget", minimum: 0, maximum: 10, default: 7,
  }),
  {
    id: "stepper", title: "Section stepper",
    description: "Object properties become steps. API-backed step submissions are demonstrated in the Playground.",
    stepper: true,
    properties: {
      personal: { type: "object", title: "Personal", required: true,
        properties: { name: { type: "string", title: "Name", required: true, minLength: 1, width: 12 } } },
      preferences: { type: "object", title: "Preferences", required: true,
        properties: { updates: { type: "boolean", title: "Receive updates", default: false, width: 12 } } },
    },
  },
];
