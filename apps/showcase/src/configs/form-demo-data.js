export const formCountries = [
  { value: "IN", label: "India" }, { value: "US", label: "United States" }, { value: "DE", label: "Germany" },
];

export const formStates = [
  { value: "IN-KA", label: "Karnataka", country: "IN" },
  { value: "IN-MH", label: "Maharashtra", country: "IN" },
  { value: "US-CA", label: "California", country: "US" },
  { value: "US-NY", label: "New York", country: "US" },
  { value: "DE-BE", label: "Berlin", country: "DE" },
  { value: "DE-BY", label: "Bavaria", country: "DE" },
];

export const formCities = [
  { value: "blr", label: "Bengaluru", state: "IN-KA" },
  { value: "mys", label: "Mysuru", state: "IN-KA" },
  { value: "bom", label: "Mumbai", state: "IN-MH" },
  { value: "pnq", label: "Pune", state: "IN-MH" },
  { value: "sfo", label: "San Francisco", state: "US-CA" },
  { value: "lax", label: "Los Angeles", state: "US-CA" },
  { value: "nyc", label: "New York City", state: "US-NY" },
  { value: "buf", label: "Buffalo", state: "US-NY" },
  { value: "ber", label: "Berlin", state: "DE-BE" },
  { value: "muc", label: "Munich", state: "DE-BY" },
  { value: "nue", label: "Nuremberg", state: "DE-BY" },
];

export const reservedFormUsernames = ["admin", "root", "demo", "support", "sample_user"];
