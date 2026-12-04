const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "../data/dummyDoctorData.json");
const doctors = JSON.parse(fs.readFileSync(file, "utf8"));

console.log("\n--- JSON DOCTOR PROFILE FIELDS ---");
console.log("Total profiles:", doctors.length);

const fields = [
  "userId",
  "name",
  "email",
  "specialization",
  "experience",
  "availability",
  "location",
  "contact",
  "image"
];

for (const field of fields) {
  const count = doctors.filter((doctor) => {
    const value = doctor[field];

    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "number") return true;

    return Boolean(value && String(value).trim());
  }).length;

  console.log(`${field}: ${count}/${doctors.length} populated`);
}

console.log("\nOther field names:");
console.log(
  [...new Set(doctors.flatMap((doctor) => Object.keys(doctor)))]
    .filter((field) => !fields.includes(field))
);
