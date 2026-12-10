import { formCities, formCountries, formStates } from "@/configs/form-demo-data";

export function GET(request) {
  const params = new URL(request.url).searchParams;
  const source = params.get("source");
  const country = params.get("country");
  const state = params.get("state");
  const query = params.get("query") ?? "";
  const selected = params.get("selectedValue");
  const headers = { "Cache-Control": "no-store" };
  if (query.length > 100) return Response.json({ error: "Search text must be 100 characters or fewer." }, { status: 400, headers });
  let items;
  if (source === "countries") items = formCountries;
  else if (source === "states") {
    if (!formCountries.some((entry) => entry.value === country)) {
      return Response.json({ error: "Choose a country from this demo's catalog." }, { status: 400, headers });
    }
    items = formStates.filter((entry) => entry.country === country);
  } else if (source === "cities") {
    if (!formStates.some((entry) => entry.value === state && entry.country === country)) {
      return Response.json({ error: "Choose a state belonging to the selected country." }, { status: 400, headers });
    }
    items = formCities.filter((entry) => entry.state === state);
  } else return Response.json({ error: "Unknown demo options source." }, { status: 400, headers });
  const matches = selected !== null ? items.filter((entry) => entry.value === selected)
    : items.filter((entry) => entry.label.toLowerCase().includes(query.toLowerCase()));
  return Response.json({ items: matches.map(({ value, label }) => ({ value, label })) }, { headers });
}
