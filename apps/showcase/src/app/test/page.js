"use client";

import DataGrid from "@datagrid/data-grid/charts";
import config from "./config";
import columns from "./columns";
import rows from "./rows";

export default function TestPage() {
    return (<>
        <DataGrid rows={rows} columns={columns} config={config}
            title="Employee directory" columnSettingsKey="test-employees"
            stateKey="test-employees" exportFileName="employees.csv" />
    </>);
}