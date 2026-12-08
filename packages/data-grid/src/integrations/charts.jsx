"use client";

import DataGrid from "../components/DataGrid/DataGrid.jsx";
import ChartWorkspace from "@datagrid/charts/workspace";

function renderCharts(controls) {
  return <ChartWorkspace {...controls} />;
}

export default function DataGridWithCharts(props) {
  return <DataGrid {...props} renderCharts={props.renderCharts ?? renderCharts} />;
}
