import { employeeDetailsResponse } from "@/server/employee-management";

export async function GET(request, { params }) {
  const { id } = await params;
  return employeeDetailsResponse(request, id);
}
