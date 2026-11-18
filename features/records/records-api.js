function isDate(value) {
  return value === null || (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function isEmployee(employee) {
  return employee !== null &&
    typeof employee === "object" &&
    Number.isInteger(employee.id) &&
    employee.id > 0 &&
    typeof employee.name === "string" && employee.name.trim().length > 0 &&
    typeof employee.department === "string" && employee.department.trim().length > 0 &&
    ["Active", "On leave"].includes(employee.status) &&
    (employee.salary === null || (Number.isFinite(employee.salary) && employee.salary >= 0)) &&
    isDate(employee.joinedAt);
}

export async function fetchEmployees(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Unable to load employees (HTTP ${response.status}).`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error("Employee API returned invalid JSON.", { cause: error });
  }

  if (
    !Array.isArray(payload?.employees) ||
    !payload.employees.every(isEmployee) ||
    new Set(payload.employees.map((employee) => employee.id)).size !== payload.employees.length
  ) {
    throw new Error("Employee API returned invalid data.");
  }
  return payload.employees;
}
