const firstNames = ["Ada", "Ben", "Chloe", "Daniel", "Ella", "Finn", "Grace", "Henry", "Ivy", "Jack"];
const lastNames = ["Morgan", "Parker", "Reed", "Lee", "Brooks", "Carter", "Evans", "Stone", "Bennett", "Foster"];
const departments = ["Engineering", "Sales", "Design", "Operations"];

const employees = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1;
  const joinedAt = new Date(Date.UTC(2019 + index % 6, index % 12, 1 + index % 27));
  return {
    id,
    name: `${firstNames[index % firstNames.length]} ${lastNames[Math.floor(index / firstNames.length)]}`,
    department: departments[index % departments.length],
    salary: id % 17 === 0 ? null : 60000 + (index % 20) * 3500,
    joinedAt: id % 23 === 0 ? null : joinedAt.toISOString().slice(0, 10),
    status: id % 7 === 0 ? "On leave" : "Active",
  };
});

const sales = Array.from({ length: 100 }, (_, index) => ({
  orderId: `ORD-${index + 1}`,
  customer: `Customer ${index + 1}`,
  region: ["North", "South", "East", "West"][index % 4],
  amount: 1250.5 + index * 75,
  soldAt: new Date(Date.UTC(2024, 5, 1 + index % 28, 23, 30)).toISOString(),
}));

const blogs = Array.from({ length: 100 }, (_, index) => ({
  slug: `post-${index + 1}`,
  title: `Article ${index + 1}`,
  author: ["Kai", "Mina", "Ren", "Yuki"][index % 4],
  authorEmail: `author${index + 1}@example.com`,
  earnings: index % 9 === 0 ? null : 1250 + index * 100,
  publishedAt: new Date(Date.UTC(2024, 5, 1 + index % 28, 18)).toISOString(),
}));

const seedData = { employees, sales, blogs };

export function createMockRecord(template, index) {
  const seed = seedData[template];
  const record = { ...seed[index % seed.length] };
  const id = index + 1;
  switch (template) {
    case "employees":
      return { ...record, id, name: id <= seed.length ? record.name : `${record.name} ${id}` };
    case "sales":
      return { ...record, orderId: `ORD-${id}`, customer: `Customer ${id}`, amount: 1250.5 + index * 75 };
    case "blogs":
      return { ...record, slug: `post-${id}`, title: `Article ${id}`, authorEmail: `author${id}@example.com` };
  }
}

export default seedData;
