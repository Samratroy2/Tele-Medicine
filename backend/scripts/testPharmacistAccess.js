
require("dotenv").config();

const readline = require("readline");

const BASE_URL = "http://localhost:5000/api";

const accounts = [
  {
    role: "admin",
    email: "admin@demo.telemedicine.test",
  },
  {
    role: "pharmacist",
    email: "pharmacist@demo.telemedicine.test",
  },
  {
    role: "patient",
    email: "patient@demo.telemedicine.test",
  },
];

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function login(email, password) {
  const response = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok || !data.token) {
    throw new Error(`Login failed for ${email}`);
  }

  return data.token;
}

async function testRequest(label, url, token, expectedStatus) {
  const headers = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  const response = await fetch(`${BASE_URL}${url}`, { headers });

  const passed = response.status === expectedStatus;

  console.log(
    `${passed ? "PASS" : "FAIL"} - ${label} ` +
    `(HTTP ${response.status}; expected ${expectedStatus})`
  );

  if (!passed) {
    const body = await response.text();
    console.log("Response:", body.slice(0, 300));
  }

  return passed;
}

async function main() {
  try {
    const tokens = {};

    for (const account of accounts) {
      const password = await ask(
        `Enter password for ${account.role} demo account: `
      );

      tokens[account.role] = await login(
        account.email,
        password
      );
    }

    console.log("\n--- ADMIN TESTS ---");

    await testRequest(
      "Admin accesses pharmacist directory",
      "/pharmacists",
      tokens.admin,
      200
    );

    await testRequest(
      "Admin accesses pharmacist details",
      "/pharmacists/demo_pharmacist",
      tokens.admin,
      200
    );

    await testRequest(
      "Admin searches medicines",
      "/pharmacists/search/medicine?name=Paracetamol",
      tokens.admin,
      200
    );

    console.log("\n--- PHARMACIST TESTS ---");

    await testRequest(
      "Pharmacist accesses directory",
      "/pharmacists",
      tokens.pharmacist,
      200
    );

    await testRequest(
      "Pharmacist accesses own profile",
      "/pharmacists/me",
      tokens.pharmacist,
      200
    );

    await testRequest(
      "Pharmacist searches medicines",
      "/pharmacists/search/medicine?name=Paracetamol",
      tokens.pharmacist,
      200
    );

    console.log("\n--- PATIENT TESTS ---");

    await testRequest(
      "Patient searches medicines",
      "/pharmacists/search/medicine?name=Paracetamol",
      tokens.patient,
      200
    );

    await testRequest(
      "Patient cannot access pharmacist directory",
      "/pharmacists",
      tokens.patient,
      403
    );

    await testRequest(
      "Patient cannot access pharmacist details",
      "/pharmacists/demo_pharmacist",
      tokens.patient,
      403
    );

    await testRequest(
      "Patient cannot access pharmacist own-profile endpoint",
      "/pharmacists/me",
      tokens.patient,
      403
    );

    console.log("\n--- UNAUTHENTICATED TESTS ---");

    await testRequest(
      "Unauthenticated user cannot access directory",
      "/pharmacists",
      null,
      401
    );

    await testRequest(
      "Unauthenticated user cannot search medicines",
      "/pharmacists/search/medicine?name=Paracetamol",
      null,
      401
    );

    console.log("\nPharmacist access tests completed.");

  } catch (error) {
    console.error("\nTest failed:", error.message);
  }
}

main();
