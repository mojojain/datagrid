const firstNames = ["Ada", "Ben", "Chloe", "Daniel", "Ella", "Finn", "Grace", "Henry", "Ivy", "Jack"];
const lastNames = ["Morgan", "Parker", "Reed", "Lee", "Brooks", "Carter", "Evans", "Stone", "Bennett", "Foster"];
const departments = ["Engineering", "Sales", "Design", "Operations"];

const employees = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1;
  const firstName = firstNames[index % firstNames.length];
  const lastName = lastNames[Math.floor(index / firstNames.length)];
  const joinedAt = new Date(Date.UTC(2019 + index % 6, index % 12, 1 + index % 27));

  return {
    id,
    name: `${firstName} ${lastName}`,
    department: departments[index % departments.length],
    salary: id % 17 === 0 ? null : 60000 + (index % 20) * 3500,
    joinedAt: id % 23 === 0 ? null : joinedAt.toISOString().slice(0, 10),
    status: id % 7 === 0 ? "On leave" : "Active",
  };
});

export function GET(request) {
  const scenario = new URL(request.url).searchParams.get("scenario") ?? "success";
  if (scenario === "error") {
    return Response.json({ error: "The demo API is temporarily unavailable." }, { status: 503 });
  }
  if (scenario === "empty") {
    return Response.json({ employees: [] });
  }
  if (scenario !== "success") {
    return Response.json({ error: "Unknown demo scenario." }, { status: 400 });
  }
  return Response.json({ employees });
}
