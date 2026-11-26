import { createRecordResponse, deleteRecordsResponse, saveRecordResponse } from "@/services/record-handlers";
import { demoMutationResponse, demoRecordsResponse } from "@/services/demo-records";

export function GET(request) {
  return demoRecordsResponse(request, "default");
}

export function PATCH(request) {
  return demoMutationResponse(request, "default", saveRecordResponse);
}

export function DELETE(request) {
  return demoMutationResponse(request, "default", deleteRecordsResponse);
}

export function POST(request) {
  return demoMutationResponse(request, "default", createRecordResponse);
}
