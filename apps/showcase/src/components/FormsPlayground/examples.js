const text = (title, extra = {}) => ({ type: "string", title, minLength: 1, ...extra });
const section = (title, properties, required = []) => ({
  type: "object", title,
  properties: Object.fromEntries(Object.entries(properties).map(([name, field]) =>
    [name, { ...field, required: required.includes(name),
      width: field.width ?? (field.type === "object" || field.type === "array" ? 12 : 6) }])),
  additionalProperties: false,
});

export const connectedFields = {
  username: {
    type: "string", title: "Username", required: true, width: 6, minLength: 3, maxLength: 24,
    pattern: "^[A-Za-z][A-Za-z0-9_]*$", placeholder: "Try admin, then another name", leadingIcon: "user",
    validators: [{ name: "usernameAvailable", debounceMs: 350, successMessage: "Available in this demo." }],
  },
  country: {
    type: "string", title: "Country", required: true, width: 6, default: "IN",
    dataSource: { name: "countries" }, placeholder: "Choose a country",
  },
  state: {
    type: "string", title: "State", width: 6,
    requiredWhen: { field: "/country", operator: "notEmpty" },
    dataSource: { name: "states", params: { country: { field: "/country" } } },
    placeholder: "Choose a state",
  },
  city: {
    type: "string", title: "City", width: 6, widget: "autocomplete", trailingIcon: "search",
    requiredWhen: { field: "/state", operator: "notEmpty" },
    dataSource: { name: "cities", params: { country: { field: "/country" }, state: { field: "/state" } }, debounceMs: 250 },
    placeholder: "Search cities",
  },
  role: {
    type: "string", title: "Role (JSON options)", required: true, width: 6, default: "employee",
    dataSource: { items: [
      { value: "employee", label: "Employee" }, { value: "manager", label: "Manager" }, { value: "analyst", label: "Analyst" },
    ] },
  },
};

export const examples = [
  {
    id: "connected",
    title: "Connected fields",
    description: "API dropdowns, city autocomplete, live username checks, conditions, matching, icons and composed controls. Catalogs and availability are illustrative, not account registration.",
    errorPath: "/username",
    config: {
      schema: {
        type: "object", title: "Connected form controls", additionalProperties: false,
        properties: {
          ...connectedFields,
          cityText: {
            type: "string", title: "City text suggestions (optional)", width: 12, widget: "autocomplete", freeText: true,
            dataSource: { name: "cities", params: { country: { field: "/country" }, state: { field: "/state" } } },
            placeholder: "Choose a suggestion or keep your own text", trailingIcon: "search",
          },
          accountType: { type: "string", title: "Account type", enum: ["personal", "business"], default: "personal", width: 6 },
          company: {
            type: "string", title: "Company", width: 12, minLength: 1, pattern: "\\S", placeholder: "Company name",
            visibleWhen: { field: "/accountType", operator: "equals", value: "business" },
            requiredWhen: { field: "/accountType", operator: "equals", value: "business" },
          },
          phone: { type: "string", title: "Phone with country code", widget: "phone", defaultCountry: "IN",
            width: 12, leadingIcon: "phone", placeholder: "Phone number" },
          identifier: {
            type: "string", title: "Demo identifier", widget: "identifier", width: 6,
            mask: "#### #### ####", maskOnBlur: true, visibleDigits: 4, sensitive: true, leadingIcon: "lock",
            help: "A grouped-number example only, not Aadhaar verification. Do not enter real identity information.",
          },
          length: {
            type: "object", title: "Length", widget: "measurement", width: 6,
            units: ["px", "cm", "m"], defaultUnit: "cm",
            properties: { value: { type: "number", minimum: 0, maximum: 10000 }, unit: { type: "string" } },
            help: "Changing the unit keeps the amount unchanged.",
          },
          password: {
            type: "string", title: "Demo password (not saved)", widget: "password", width: 6, minLength: 15,
            autocomplete: "new-password", leadingIcon: "lock", sensitive: true, submit: false,
            requiredWhen: { field: "/confirmation", operator: "notEmpty" },
          },
          confirmation: {
            type: "string", title: "Confirm password (not saved)", widget: "password", width: 6,
            autocomplete: "new-password", matchesField: "/password", sensitive: true, submit: false,
            requiredWhen: { field: "/password", operator: "notEmpty" },
          },
          reference: { type: "string", title: "Read-only value", default: "FORM-DEMO", readOnly: true, width: 6 },
          locked: { type: "string", title: "Disabled value", default: "Preview only", disabled: true, submit: false, width: 6 },
          context: { type: "string", default: "demo-context", hidden: true, submit: false },
        },
      },
      validation: { mode: "blur" },
      actions: { submitLabel: "Submit demo", successMessage: "Submitted locally. Sensitive previews are redacted.",
        failureMessage: "The demo could not be submitted." },
    },
  },
  {
    id: "registration",
    title: "Registration",
    description: "Nested sections, required fields, formats, checkboxes, radio buttons and help text.",
    errorPath: "/contact/email",
    config: {
      schema: {
        type: "object", title: "Create a profile", additionalProperties: false,
        description: "A standalone form generated entirely from data and presentation configuration.",
        properties: {
          contact: { ...section("Contact details", {
            name: text("Full name", { maxLength: 80, pattern: "\\S", width: 6, placeholder: "Alex Example", autocomplete: "name" }),
            email: text("Email", { format: "email", width: 6, placeholder: "alex@example.com", autocomplete: "email" }),
            phone: text("Phone", { pattern: "^\\+?[0-9 ()-]{7,20}$", width: 4, placeholder: "+1 555 010 1234",
              inputType: "tel", autocomplete: "tel", help: "Include a country code when relevant." }),
            birthday: text("Birthday", { format: "date", width: 4 }),
            website: text("Website", { format: "uri", width: 4, placeholder: "https://example.com" }),
          }, ["name", "email"]), required: true },
          preferences: section("Preferences", {
            contactMethod: { type: "string", title: "Preferred contact", enum: ["Email", "Phone"], default: "Email",
              widget: "radio", inline: true },
            interests: { type: "array", title: "Interests", uniqueItems: true, default: ["Charts"], width: 6, widget: "checkboxes",
              items: { type: "string", enum: ["Data grids", "Charts", "Dynamic forms", "APIs"] } },
            newsletter: { type: "boolean", title: "Send me product updates", default: false, width: 12 },
            bio: { type: "string", title: "About you", maxLength: 500, width: 12, placeholder: "Tell us a little about yourself.",
              widget: "textarea", rows: 4 },
          }),
        },
      },
      actions: { submitLabel: "Create profile", successMessage: "Profile submitted locally for this demo.",
        failureMessage: "The profile could not be submitted." },
    },
  },
  {
    id: "onboarding",
    title: "Onboarding wizard",
    description: "Three steps, retained answers, conditional employment fields and repeatable equipment requests.",
    errorPath: "/personal/email",
    config: {
      schema: {
        type: "object", title: "Employee onboarding", stepper: true, additionalProperties: false,
        description: "Each step calls the demo API after validation. Try reject as the personal name to see a per-step API error.",
        properties: {
          personal: { ...section("Personal details", {
            name: text("Full name", { maxLength: 80, pattern: "\\S", width: 6, placeholder: "Alex Example",
              help: "Type reject to try the personal-step API error." }),
            email: text("Work email", { format: "email", width: 6, placeholder: "alex@example.com" }),
            startDate: text("Start date", { format: "date", width: 12 }),
          }, ["name", "email", "startDate"]), required: true,
          onSubmit: { api: "savePersonal", submitLabel: "Save personal and continue",
            successMessage: "Personal details accepted by the demo API.", failureMessage: "Personal details could not be accepted." } },
          employment: {
            type: "object", title: "Employment details",
            required: true,
            onSubmit: { api: "saveEmployment", submitLabel: "Save employment and continue",
              successMessage: "Employment details accepted by the demo API.", failureMessage: "Employment details could not be accepted." },
            properties: {
              kind: { type: "string", title: "Employment type", enum: ["Employee", "Contractor"], default: "Employee",
                required: true, width: 6, widget: "radio" },
              department: { type: "string", title: "Department", enum: ["Engineering", "Design", "Sales", "Operations"],
                required: true, width: 6 },
              remote: { type: "boolean", title: "Remote worker", default: false, width: 12 },
            },
            if: { properties: { kind: { const: "Contractor", required: true } } },
            then: {
              properties: {
                agency: text("Agency / company", { required: true, width: 6 }),
                hourlyRate: { type: "number", title: "Hourly rate", minimum: 1, maximum: 1000, required: true, width: 6 },
              },
            },
            else: {
              properties: {
                manager: text("Manager", { required: true, width: 6 }),
                annualSalary: { type: "number", title: "Annual salary", minimum: 1, maximum: 10000000, required: true, width: 6 },
              },
            },
          },
          equipment: { ...section("Equipment and consent", {
            devices: {
              type: "array", title: "Requested devices", minItems: 1, maxItems: 5,
              addable: true, removable: true, orderable: true, copyable: true,
              items: section("Device", {
                device: { type: "string", title: "Device", enum: ["Laptop", "Monitor", "Keyboard", "Headset"], width: 8, placeholder: "Choose a device" },
                quantity: { type: "integer", title: "Quantity", minimum: 1, maximum: 3, default: 1, width: 4 },
              }, ["device", "quantity"]),
            },
            notes: { type: "string", title: "Setup notes", maxLength: 500, width: 12, placeholder: "Any setup requirements?",
              widget: "textarea" },
            accepted: { type: "boolean", title: "I agree to the equipment policy", const: true, default: false },
          }, ["devices", "accepted"]), required: true,
          onSubmit: { api: "saveEquipment", submitLabel: "Finish onboarding",
            successMessage: "Equipment details accepted by the demo API.", failureMessage: "Equipment details could not be accepted." } },
        },
      },
      actions: { submitLabel: "Finish onboarding", successMessage: "All steps accepted. The final preview stays in this page.",
        failureMessage: "Onboarding could not be completed." },
    },
  },
  {
    id: "project",
    title: "Project request",
    description: "Repeatable objects, numeric limits, custom widgets and explicit server-error handling.",
    errorPath: "/approval/email",
    config: {
      schema: {
        type: "object", title: "Plan a project", additionalProperties: false,
        properties: {
          request: { ...section("Project brief", {
            name: text("Project name", { maxLength: 100, pattern: "\\S", width: 8, placeholder: "Customer portal" }),
            budget: { type: "number", title: "Budget", minimum: 100, maximum: 1000000, multipleOf: 100, width: 4, placeholder: "10000" },
            priority: { type: "string", title: "Priority", enum: ["Low", "Normal", "High"], default: "Normal" },
            confidence: { type: "integer", title: "Confidence", minimum: 0, maximum: 10, default: 7,
              widget: "ScoreWidget", help: "This native range control is supplied through the widgets registry." },
            brief: text("Brief", { minLength: 20, maxLength: 1000, width: 12, placeholder: "Describe the goals and expected outcome.",
              widget: "textarea", rows: 4 }),
          }, ["name", "budget", "brief"]), required: true },
          milestones: {
            type: "array", title: "Milestones", minItems: 1, maxItems: 6,
            required: true, width: 12, addable: true, removable: true, orderable: true, copyable: true,
            items: section("Milestone", {
              title: text("Title", { maxLength: 100, width: 4 }),
              due: text("Due date", { format: "date", width: 4 }),
              allocation: { type: "integer", title: "Allocation (%)", minimum: 1, maximum: 100, default: 25, width: 4 },
            }, ["title", "due"]),
          },
          approval: { ...section("Approval", {
            email: text("Approver email", { format: "email" }),
            confirmed: { type: "boolean", title: "This request is ready for review", const: true, default: false },
          }, ["email", "confirmed"]), required: true },
        },
      },
      layout: { density: "compact" },
      actions: { submitLabel: "Submit request", successMessage: "Project request submitted locally for this demo.",
        failureMessage: "The project request could not be submitted." },
    },
  },
];
