import {
  employeeManagementResponse,
  replayEmployeeManagementResponse,
  saveEmployeeManagementResponse,
} from "@/server/employee-management";

export function GET(request) {
  return employeeManagementResponse(request);
}

export function PATCH(request) {
  return saveEmployeeManagementResponse(request);
}

export function POST(request) {
  return replayEmployeeManagementResponse(request);
}
