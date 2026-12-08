"use client";

import ApiGrid from "@datagrid/data-grid/api";
import DataGridWithCharts from "@datagrid/data-grid/charts";
import AddRecordDrawer from "@datagrid/dynamic-form/drawer";
import { useMemo } from "react";
import { splitGridBinding } from "@datagrid/data-grid/validation";

function renderCreateForm(controls) {
  return <AddRecordDrawer {...controls} />;
}

export default function ShowcaseApiGrid(props) {
  const binding = useMemo(() => splitGridBinding(props.config), [props.config]);
  return <ApiGrid {...props} {...binding}
    columns={props.columns === undefined ? binding.columns : props.columns}
    requestConfig={props.requestConfig === undefined ? props.config : props.requestConfig}
    GridComponent={props.GridComponent ?? DataGridWithCharts}
    renderCreateForm={props.renderCreateForm ?? renderCreateForm} />;
}
