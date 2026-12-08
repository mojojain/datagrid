import { createRecordResponse, deleteRecordsResponse, saveRecordResponse } from "@/server/record-handlers";
import { demoMutationResponse, demoRecordsResponse } from "@/server/demo-records";

export function GET(request) {
  return demoRecordsResponse(request, "employees");
}

export function PATCH(request) {
  return demoMutationResponse(request, "employees", saveRecordResponse);
}

export function DELETE(request) {
  return demoMutationResponse(request, "employees", deleteRecordsResponse);
}

export function POST(request) {
  return demoMutationResponse(request, "employees", createRecordResponse);
}
