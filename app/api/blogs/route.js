import { connection } from "next/server";
import { createRecordResponse, deleteRecordsResponse, saveRecordResponse } from "@/services/record-handlers";
import { demoMutationResponse, demoRecordsResponse } from "@/services/demo-records";

export async function GET(request) {
  // Synchronous SQLite reads must not be prerendered.
  await connection();
  return demoRecordsResponse(request, "blogs");
}

export function PATCH(request) {
  return demoMutationResponse(request, "blogs", saveRecordResponse);
}

export function DELETE(request) {
  return demoMutationResponse(request, "blogs", deleteRecordsResponse);
}

export function POST(request) {
  return demoMutationResponse(request, "blogs", createRecordResponse);
}
