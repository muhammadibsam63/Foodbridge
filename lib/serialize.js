// Convert Mongoose documents / ObjectIds / Dates to plain JSON-safe values
// that can be passed from Server Components to Client Components.
export function serialize(value) {
  if (value === null || value === undefined) return value;
  return JSON.parse(JSON.stringify(value));
}
