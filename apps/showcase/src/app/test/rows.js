import { createMockRecord } from "@/server/mock-data";
import { employeeOptions } from "./columns";

const projects = [
  "Customer portal", "Analytics platform", "Design system",
  "Operations workspace", "Reporting service", "Infrastructure upgrade",
];
const projectRoles = ["Contributor", "Reviewer", "Lead"];

const rows = Array.from({ length: 10000 }, (_, index) => {
  const employee = createMockRecord("employees", index);
  const employeeCode = `EMP-${String(employee.id).padStart(5, "0")}`;
  const department = employeeOptions.departments.indexOf(employee.department);

  return {
    ...employee,
    employeeCode,
    email: `employee${String(employee.id).padStart(5, "0")}@example.com`,
    age: 26 + index % 35,
    designation: employeeOptions.designations[department * 2 + Math.floor(index / 4) % 2],
    employment: employeeOptions.employmentTypes[index % employeeOptions.employmentTypes.length],
    location: employeeOptions.locations[index % employeeOptions.locations.length],
    manager: `Manager ${Math.floor(index / 25) % 100 + 1}`,
    bonus: employee.id % 13 === 0 ? null
      : Math.round((employee.salary ?? 60000) * (index % 6 + 1) / 100),
    performance: 55 + index * 7 % 46,
    rating: (index % 9 + 2) / 2,
    monthlyHours: Array.from({ length: 6 }, (_, month) => 120 + (index * 11 + month * 7) % 65),
    knowsReact: index % 2,
    knowsSql: Math.floor(index / 2) % 2,
    knowsPython: Math.floor(index / 4) % 2,
    profileUrl: `https://example.com/employees/${employeeCode}`,
    notes: `Synthetic employee ${employeeCode}.\nFixture data for grid configuration and interactions.`,
    assignments: Array.from({ length: 2 }, (_, assignment) => ({
      id: `${employeeCode}-A${assignment + 1}`,
      project: projects[(index + assignment) % projects.length],
      role: projectRoles[(Math.floor(index / 6) + assignment) % projectRoles.length],
      allocation: assignment === 0 ? 60 : 40,
      startedAt: new Date(Date.UTC(2025, index % 12, 1 + (index + assignment * 3) % 27)).toISOString().slice(0, 10),
      status: (index + assignment) % 4 === 0 ? "Completed" : "Active",
    })),
  };
});

export default rows;
