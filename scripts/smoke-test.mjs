import { readFile } from "node:fs/promises";

const requiredFiles = ["index.html", "styles.css", "app.js", "README.md", "LICENSE"];
const contents = await Promise.all(requiredFiles.map((file) => readFile(file, "utf8")));
const combined = contents.join("\n");

const checks = [
  ["localStorage persistence", combined.includes("localStorage")],
  ["print action", combined.includes("window.print")],
  ["print stylesheet", combined.includes("@media print")],
  ["JSON export", combined.includes("application/json")],
  ["open-source license", combined.includes("MIT License")],
];

const failures = checks.filter(([, passed]) => !passed);

if (failures.length > 0) {
  console.error("Smoke test failed:");
  for (const [name] of failures) console.error(`- ${name}`);
  process.exit(1);
}

console.log("Smoke test passed.");
