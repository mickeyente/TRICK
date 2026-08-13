const fs = require("fs");
const path = require("path");

const backendBaseUrl = String(process.env.BACKEND_BASE_URL || "").trim();
const targetPath = path.join(__dirname, "..", "js", "runtime-config.js");

const fileContent = `(function configureRuntime() {
  const backendBaseUrl = ${JSON.stringify(backendBaseUrl)};
  if (backendBaseUrl) {
    window.BACKEND_BASE_URL = backendBaseUrl;
  }
})();
`;

fs.writeFileSync(targetPath, fileContent, "utf8");
console.log(`runtime-config.js generated with BACKEND_BASE_URL=${backendBaseUrl || "<empty>"}`);