export const formDocumentation = {
  title: "Dynamic Form guide",
  introduction: "A configuration-first form engine built on RJSF and AJV. Validation and presentation live together on each field; providers connect application behavior.",
  sections: [
    {
      id: "quick-start", title: "Getting started",
      paragraphs: [
        "Use the named DynamicForm export from @datagrid/dynamic-form. The default export remains the legacy AddRecordDrawer. These are private workspace source packages; consuming bundlers need JSX and CSS Modules support.",
        "In Next.js, put function props and provider registries in a Client Component. Configuration and initial values can be serializable props from the server.",
      ],
      examples: [{
        title: "A complete two-field form",
        code: `"use client";

import { DynamicForm } from "@datagrid/dynamic-form";

const config = {
  schema: {
    type: "object", title: "Contact details", additionalProperties: false,
    properties: {
      name: { type: "string", title: "Name", required: true,
        minLength: 1, width: 6, placeholder: "Your name" },
      email: { type: "string", title: "Email", required: true,
        format: "email", width: 6, placeholder: "you@example.com" },
    },
  },
  actions: {
    submitLabel: "Save contact",
    successMessage: "Contact saved.",
    failureMessage: "The contact could not be saved.",
  },
};

export default function ContactForm({ onSave }) {
  return <DynamicForm config={config}
    onSubmit={async (values, { signal }) => onSave(values, { signal })} />;
}`,
      }],
      note: "Passing onCreate selects the legacy column-based form. Use onSubmit for the schema-driven renderer.",
      links: [
        { title: "Try complete workflows", href: "/dynamic-form/showcase" },
        { title: "Edit a form configuration", href: "/dynamic-form/playground" },
      ],
    },
    {
      id: "field-properties", title: "Fields, layout and validation",
      paragraphs: [
        "Define every field under schema.properties, including nested sections and repeated-item properties. Fields span a 12-unit row: 6 is half, 4 is one third and the default 12 is full-width. Small screens stack fields.",
        "Inline required flags normalize to the containing object's required array. A required string can still be blank unless minLength or a trusted pattern forbids it. A required boolean may be false; use const: true for mandatory agreements.",
        "Use trusted developer-authored schemas and regular expressions. The client validator does not replace authoritative server validation or make arbitrary schemas safe to execute.",
      ],
      table: {
        label: "Dynamic Form field properties", columns: ["Property", "Behavior"],
        rows: [
          ["required", "true or false; standard object-level required arrays remain supported."],
          ["width / placeholder", "An integer from 1 to 12 and a hint for supported controls. A placeholder never supplies a value."],
          ["type / format / enum", "JSON Schema types, format checks and choices. Numbers and booleans remain typed values."],
          ["minLength / pattern / minimum / maximum", "String and numeric validation constraints; arrays support minItems, maxItems and uniqueItems."],
          ["widget / help / rows / inline", "Control choice, help text, textarea height and inline choice layout."],
          ["disabled / readOnly", "Prevent editing, but do not bypass schema validation or parent submission locks."],
          ["hidden / submit / sensitive", "Hide presentation, omit a validated value from submission, or redact preview metadata. These are independent settings."],
          ["leadingIcon / trailingIcon", "Registered decorative icons at logical start/end, mirrored in RTL."],
          ["addable / removable / orderable / copyable", "Controls for repeated array items."],
        ],
      },
      note: "There is no public uiSchema or layout.columns. Put widget, help, required, width and other presentation settings on the property itself.",
    },
    {
      id: "controls", title: "Available controls",
      table: {
        label: "Dynamic Form control selection", columns: ["Control", "Configuration and value"],
        rows: [
          ["Text and native formats", "String inputs, textarea, email, URI, password, date/time, color and numeric/range controls."],
          ["Single and multiple choices", "enum with select/radio; array items.enum with uniqueItems and widget: select for a searchable checkbox dropdown."],
          ["Checkbox group", "An array of enum values with widget: checkboxes stays visible without a dropdown."],
          ["phone", "widget: phone and optional defaultCountry: IN. The closed selector shows +91; country names stay in the menu. Values use international E.164 representation."],
          ["identifier", "A canonical digit string. mask defaults to #### #### ####, maskOnBlur to true and visibleDigits to 4. Masking/redaction is not identity verification or encryption."],
          ["measurement", "An object { value, unit } with units and defaultUnit. Numeric limits belong in properties.value. Changing units does not convert the amount."],
          ["autocomplete", "API-backed suggestions store an option ID by default. freeText: true stores text instead and permits values outside the options."],
          ["Custom widgets", "Register a React widget by name through widgets. Implement the RJSF value, onChange, labeling, disabled and read-only contract."],
        ],
      },
      links: [{ title: "Try every control individually", href: "/dynamic-form/components" }],
    },
    {
      id: "conditions", title: "Conditional fields and matching",
      paragraphs: [
        "visibleWhen and requiredWhen use field references with equals, notEquals, in, notIn, empty or notEmpty. Compose rules using all, any or not. References are absolute JSON pointers or ./sibling paths, not executable expressions.",
        "Inactive fields normally retain draft answers but leave validation/submission. whenInactive: clear also removes their draft value and is required for conditions inside repeated items. Static hidden fields still validate and submit unless configured otherwise.",
      ],
      examples: [{
        title: "Conditional company and password-confirmation definitions",
        code: `const properties = {
  accountType: { type: "string", enum: ["personal", "business"] },
  company: {
    type: "string", title: "Company", width: 12, minLength: 1,
    visibleWhen: { field: "/accountType", operator: "equals", value: "business" },
    requiredWhen: { field: "/accountType", operator: "equals", value: "business" },
  },
  password: { type: "string", title: "Password", widget: "password",
    required: true, minLength: 15 },
  confirmation: { type: "string", title: "Confirm password", widget: "password",
    required: true, matchesField: "/password", submit: false },
};`,
      }],
      note: "Matching compares values without trimming or case-folding. Hidden values are not secrets, and redacted previews do not remove values from raw application state.",
    },
    {
      id: "providers", title: "Options, cascades and asynchronous checks",
      paragraphs: [
        "dataSource accepts inline items or the name of a providers.options entry. Parameters are literals or explicit field references. Changing a dependency clears stale selected descendants by default.",
        "Options providers receive params, query, selectedValue, signal, locale and context. Return an array or { items } of unique scalar values with text labels and optional disabled flags. Catalogs must be complete and contain at most 1,000 items; use bounded autocomplete searches for larger catalogs.",
        "validators names refer to providers.validators functions receiving value, declared params, signal, locale and context. Return { valid: boolean, message?: string }. Checks are debounced and rerun on Next/Submit; failures remain visible. Availability checks never reserve a username.",
        "Requests support cancellation and stale-response protection. Completed option responses cache per form for 30 seconds by default; cacheMs: 0 disables caching. Keep registries stable and replace them when authorization or context changes.",
      ],
      examples: [{
        title: "Cascading fields and a named live check",
        code: `const properties = {
  country: { type: "string", title: "Country",
    dataSource: { name: "countries" } },
  state: { type: "string", title: "State",
    dataSource: { name: "states",
      params: { country: { field: "/country" } } } },
  username: { type: "string", title: "Username", minLength: 3,
    validators: [{ name: "usernameAvailable", debounceMs: 350 }] },
};

// loadStates and checkUsername are application-owned async functions.
const providers = {
  options: {
    countries: [{ value: "IN", label: "India" }],
    states: ({ params, signal }) => loadStates(params.country, { signal }),
  },
  validators: {
    usernameAvailable: ({ value, signal }) => checkUsername(value, { signal }),
  },
};

<DynamicForm config={{ schema: { type: "object", properties } }}
  providers={providers} onSubmit={save} />;`,
      }],
      note: "Autocomplete ID providers must resolve selectedValue, even when it is outside the current search result. The backend must enforce current option membership and atomic uniqueness.",
    },
    {
      id: "stepper", title: "Multi-step forms and section actions",
      paragraphs: [
        "Set schema.stepper beside properties. Each top-level object property becomes a step, in property order. Put conditional fields inside those sections, not on step membership. The legacy steps array remains supported but cannot be mixed with schema.stepper.",
        "Next validates the current section and awaits its registered action before advancing. Failure stays on the step with the configured failure message and actual reason. The final button validates the whole form, runs the last action, then invokes the form-level onSubmit when present.",
      ],
      examples: [{
        title: "Inline section submission configuration",
        code: `const wizardConfig = {
  schema: {
    type: "object", stepper: true,
    properties: {
      personal: {
        type: "object", title: "Personal", required: true,
        properties: {
          name: { type: "string", title: "Name", required: true, minLength: 1 },
        },
        onSubmit: {
          api: "savePersonal",
          successMessage: "Personal details accepted.",
          failureMessage: "Personal details could not be saved.",
        },
      },
      preferences: {
        type: "object", title: "Preferences",
        properties: { updates: { type: "boolean", title: "Send updates" } },
      },
    },
  },
  appearance: { showStepper: true },
};`,
      }],
      note: "api names a providers.actions handler, not a URL. It receives projected section values, params, stepId, idempotencyKey, signal, locale and context, and must return { success: boolean, message?: string }. The backend must enforce idempotency; step saves are not a transaction. Hiding appearance.showStepper keeps wizard behavior, unlike schema.stepper: false. Wizards use submit-time validation.",
    },
    {
      id: "submission", title: "Values, submission and server errors",
      paragraphs: [
        "initialValues initializes an uncontrolled form. For a controlled form, supply both value and onChange(values, meta). Reset restores initial values and defaults. Remount with a new key when replacing a schema.",
        "onSubmit receives projected record values and context containing signal and redactedValues. Throw a normal error for submission failure, or FormSubmissionError with JSON-pointer field errors for inline feedback. Preview redaction does not encrypt data or make raw values safe to log.",
      ],
      examples: [{
        title: "Map an application server error to a field",
        code: `import { FormSubmissionError } from "@datagrid/dynamic-form";

throw new FormSubmissionError("Please review the form.", {
  "/contact/email": "This email is already registered.",
});`,
      }],
      table: {
        label: "Dynamic Form public configuration", columns: ["Setting or prop", "Default and behavior"],
        rows: [
          ["validation.mode / showSummary", "submit and true. Single-page forms also support change and blur."],
          ["appearance.design", "inherit; also light, dark, graphite, contrast and minimalist."],
          ["layout.density", "comfortable by default; compact reduces spacing without changing field widths."],
          ["appearance.showFrame / showTitle / showDescription / showStepper", "All true. showFrame controls border/background together; showStepper controls numeric navigation only."],
          ["behavior.disabled / readOnly / resetOnSuccess", "All false. behavior.omitExtraData defaults to true."],
          ["actions.showSubmit / showReset", "Both true. Additional action settings control button labels and successMessage/failureMessage."],
          ["onBusyChange", "Receives the current pending state; use it to coordinate surrounding controls during validation/submission."],
          ["locale / direction", "Component props override config, which inherits the provider. English, Arabic and German catalogs; Arabic defaults RTL."],
          ["widgets / fields / templates / icons", "React extension registries. customValidate, transformErrors and formContext support application-specific integration."],
          ["readFormConfig / prepareFormConfig", "Read author configuration with defaults, or also compile the validation schema, internal presentation metadata and derived steps."],
        ],
      },
    },
    {
      id: "grid-integration", title: "Use the form in DataGrid Add Row",
      paragraphs: [
        "Pass addFormConfig and addFormProps to the grid. The schema drawer delegates creation through the grid's normal local/API path, retains grid validation/history, and closes only after successful creation.",
        "Submitted top-level names must match scalar column fields, excluding the row ID. For nested forms, provide addFormProps.mapValues to produce the grid record. Do not override config, onSubmit or onCreate inside addFormProps.",
      ],
      examples: [{
        title: "Configure the Add Row drawer",
        code: `<DataGrid rows={rows} columns={columns} config={gridConfig}
  addFormConfig={formConfig}
  addFormProps={{ providers, mapValues: (values) => values.contact }} />`,
      }],
      links: [{ title: "Data Grid documentation", href: "/advanced-data-grid/documentation#composition" }],
    },
    {
      id: "architecture", title: "Architecture and current boundaries",
      paragraphs: [
        "The configuration compiler turns inline field extensions into Draft 7 validation and internal presentation metadata. Runtime projection handles conditions, matching, async membership and submission rules; RJSF renders the form and AJV validates its schema.",
        "The compiled schema alone is not a backend implementation of workflow extensions. Your server owns business rules, authorization, allowed options, uniqueness and password policy.",
        "OTP, CAPTCHA, upload services, bot protection, countdown/automatic submission timers and a true headless controller are not implemented. The identifier widget is not Aadhaar verification. Demo APIs validate illustrative inputs; they do not create accounts.",
      ],
    },
  ],
};
