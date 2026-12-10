import { reservedFormUsernames } from "@/configs/form-demo-data";

export function GET(request) {
  const value = new URL(request.url).searchParams.get("value") ?? "";
  const headers = { "Cache-Control": "no-store" };
  if (!/^[A-Za-z][A-Za-z0-9_]{2,23}$/.test(value)) {
    return Response.json({ error: "Use 3-24 letters, numbers or underscores, starting with a letter." }, { status: 400, headers });
  }
  const valid = !reservedFormUsernames.includes(value.toLowerCase());
  return Response.json({ valid, ...(valid ? {} : { message: "That username is reserved in this demo." }) }, { headers });
}
