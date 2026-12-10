"use client";

import { canExpand, descriptionId, getTemplate, getUiOptions, titleId } from "@rjsf/utils";
import { fieldPointer } from "../runtime/fields.js";
import styles from "./Form.module.css";

export function ObjectFieldTemplate(props) {
  const { fieldPathId, properties, registry, schema, uiSchema, title, description,
    required, disabled, readonly, formData, onAddProperty, optionalDataControl } = props;
  const context = registry.formContext;
  const root = fieldPathId.path.length === 0;
  const stepSection = context.config.schema.stepper === true && fieldPathId.path.length === 1 &&
    context.activeFields?.includes(String(fieldPathId.path[0]));
  if (!properties.length && !schema.properties && (schema.oneOf || schema.anyOf)) return null;
  const options = getUiOptions(uiSchema);
  const Title = getTemplate("TitleFieldTemplate", registry, options);
  const Description = getTemplate("DescriptionFieldTemplate", registry, options);
  const { AddButton } = registry.templates.ButtonTemplates;
  return <fieldset id={fieldPathId.$id} className={styles.object}>
    {title && !root && !stepSection &&
      <Title id={titleId(fieldPathId)} title={title} required={required} schema={schema}
        uiSchema={uiSchema} registry={registry} />}
    {description && !root && !stepSection &&
      <Description id={descriptionId(fieldPathId)} description={description}
        schema={schema} uiSchema={uiSchema} registry={registry} />}
    {optionalDataControl}
    <div className={styles.fields}>
      {properties.filter((property) =>
        (!root || !context.activeFields || context.activeFields.includes(property.name)) &&
        context.runtime.model.byPointer.get(fieldPointer([...fieldPathId.path, property.name]))?.active !== false)
        .map((property) => {
          const options = getUiOptions(uiSchema?.[property.name]);
          const width = options.gridWidth ?? 12;
          return <div key={property.name} hidden={property.hidden} className={styles.field}
            style={{ "--field-width": width }}>
            {property.content}
          </div>;
        })}
    </div>
    {canExpand(schema, uiSchema, formData) && <AddButton onClick={onAddProperty} disabled={disabled || readonly}
      uiSchema={uiSchema} registry={registry} />}
  </fieldset>;
}

export function ArrayFieldItemTemplate({ children, hasToolbar, buttonsProps, registry, uiSchema }) {
  const Buttons = getTemplate("ArrayFieldItemButtonsTemplate", registry, getUiOptions(uiSchema));
  return <div className={styles.arrayItem}>
    <div>{children}</div>
    {hasToolbar && <div className={styles.arrayActions}><Buttons {...buttonsProps} /></div>}
  </div>;
}

export function ErrorListTemplate({ errors, registry }) {
  const { labels, focusError, fieldId } = registry.formContext;
  if (!errors.length) return null;
  return <div role="alert" className={styles.errorSummary}>
    <h3>{labels.errors}</h3>
    <ul>{errors.map((error, index) => <li key={index}>
      <a href={`#${fieldId(error)}`} onClick={(event) => {
        event.preventDefault();
        focusError(error);
      }}>{error.stack}</a>
    </li>)}</ul>
  </div>;
}

function actionButton(key) {
  return function Action({ registry, id, disabled, onClick, className, style }) {
    const label = registry.translateString(key);
    return <button id={id} disabled={disabled} onClick={onClick} className={className} style={style}
      type="button" aria-label={label} title={label}>{label}</button>;
  };
}

export const ButtonTemplates = {
  AddButton: actionButton("Add"),
  CopyButton: actionButton("Copy"),
  MoveUpButton: actionButton("Move up"),
  MoveDownButton: actionButton("Move down"),
  RemoveButton: actionButton("Remove"),
  ClearButton: actionButton("clear input"),
};
