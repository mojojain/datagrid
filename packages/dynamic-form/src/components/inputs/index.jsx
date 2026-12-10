"use client";

import { getDefaultRegistry } from "@rjsf/core";
import InputFrame, { SelectControl } from "./InputFrame.jsx";
import { useFieldContext } from "./field-context.jsx";
import { AutocompleteWidget, RemoteSelectWidget } from "./OptionInputs.jsx";
import { IdentifierWidget, MeasurementField, PhoneWidget } from "./CompoundInputs.jsx";
import MultiSelectWidget from "./MultiSelectWidget.jsx";

const defaults = getDefaultRegistry().widgets;
const decorated = [
  "TextWidget", "PasswordWidget", "EmailWidget", "URLWidget", "TextareaWidget", "ColorWidget",
  "DateWidget", "DateTimeWidget", "TimeWidget", "SelectWidget", "UpDownWidget", "RangeWidget",
  "CheckboxWidget", "CheckboxesWidget", "RadioWidget", "HiddenWidget",
];

function decorate(Widget) {
  return function FormInput(props) {
    const { field, error } = useFieldContext();
    const input = <Widget {...props} required={field.required ?? props.required}
      onChange={(value, errors) => props.onChange(value, errors, props.id)}
      rawErrors={[...(props.rawErrors ?? []), ...(error ? [error] : [])]}
      aria-invalid={Boolean(props.rawErrors?.length || error)} />;
    const control = Widget === defaults.SelectWidget ? <SelectControl>{input}</SelectControl> : input;
    return field.options.leadingIcon || field.options.trailingIcon ? <InputFrame>{control}</InputFrame> : control;
  };
}

const SingleSelectWidget = decorate(defaults.SelectWidget);

function SelectWidget(props) {
  return props.multiple ? <MultiSelectWidget {...props} /> : <SingleSelectWidget {...props} />;
}

export const formWidgets = {
  ...Object.fromEntries(decorated.filter((name) => defaults[name]).map((name) => [name, decorate(defaults[name])])),
  SelectWidget,
  remoteSelect: RemoteSelectWidget,
  autocomplete: AutocompleteWidget,
  phone: PhoneWidget,
  identifier: IdentifierWidget,
};

export const formFields = { MeasurementField };

export function composeFormWidgets(widgets) {
  return { ...formWidgets, ...Object.fromEntries(Object.entries(widgets ?? {}).map(([name, Widget]) => [name, decorate(Widget)])) };
}
