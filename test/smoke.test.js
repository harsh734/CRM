const DEFAULT_BASE_URL = "http://127.0.0.1:3000";

function resolveBaseUrl() {
  const candidate =
    process.env.SMOKE_TEST_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    DEFAULT_BASE_URL;

  return candidate.replace(/\/+$/, "");
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function request(baseUrl, path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    redirect: "manual",
    ...options,
    headers: {
      "user-agent": "ril-smoke-test",
      ...(options.headers ?? {}),
    },
  });

  return response;
}

async function expectPage(baseUrl, path, expectedText) {
  const response = await request(baseUrl, path);
  assert(response.status === 200, `${path} returned ${response.status}, expected 200`);

  const body = await response.text();
  assert(
    body.includes(expectedText),
    `${path} did not include expected text: "${expectedText}"`,
  );
}

async function expectRedirect(baseUrl, path, expectedLocationPart) {
  const response = await request(baseUrl, path);
  assert(
    [301, 302, 303, 307, 308].includes(response.status),
    `${path} returned ${response.status}, expected redirect`,
  );

  const location = response.headers.get("location") ?? "";
  assert(
    location.includes(expectedLocationPart),
    `${path} redirected to "${location}" instead of containing "${expectedLocationPart}"`,
  );
}

async function expectStatus(baseUrl, path, expectedStatus) {
  const response = await request(baseUrl, path);
  assert(
    response.status === expectedStatus,
    `${path} returned ${response.status}, expected ${expectedStatus}`,
  );
}

async function expectStatusWithMethod(baseUrl, path, method, expectedStatus, body) {
  const response = await request(baseUrl, path, {
    method,
    body,
    headers: {
      "content-type": "application/json",
    },
  });
  assert(
    response.status === expectedStatus,
    `${method} ${path} returned ${response.status}, expected ${expectedStatus}`,
  );
}

async function expectSecurityHeaders(baseUrl, path) {
  const response = await request(baseUrl, path);
  assert(response.status === 200, `${path} returned ${response.status}, expected 200`);

  const hsts = response.headers.get("strict-transport-security") ?? "";
  assert(
    hsts.includes("max-age="),
    `${path} returned an unexpected HSTS policy: "${hsts}"`,
  );

  const csp = response.headers.get("content-security-policy") ?? "";
  assert(csp.includes("default-src 'self'"), `${path} is missing the expected CSP`);
  assert(csp.includes("frame-ancestors 'none'"), `${path} CSP does not block framing`);

  const permissionsPolicy = response.headers.get("permissions-policy") ?? "";
  assert(
    permissionsPolicy.includes("camera=()") &&
      permissionsPolicy.includes("microphone=()") &&
      permissionsPolicy.includes("geolocation=()"),
    `${path} is missing the expected Permissions-Policy`,
  );

  assert(
    response.headers.get("x-content-type-options") === "nosniff",
    `${path} is missing X-Content-Type-Options: nosniff`,
  );
  assert(
    (response.headers.get("x-frame-options") ?? "").includes("SAMEORIGIN"),
    `${path} is missing X-Frame-Options: SAMEORIGIN`,
  );
  assert(
    !response.headers.has("x-powered-by"),
    `${path} exposes the framework through X-Powered-By`,
  );
}

async function run() {
  const baseUrl = resolveBaseUrl();

  console.log(`Running smoke test against ${baseUrl}`);

  await expectRedirect(baseUrl, "/", "/login");
  await expectPage(baseUrl, "/login", "Welcome back");
  await expectPage(baseUrl, "/forgot-password", "Forgot password");
  await expectPage(baseUrl, "/reset-password", "Set a new password");
  await expectRedirect(baseUrl, "/dashboard", "/login");
  await expectRedirect(baseUrl, "/leads", "/login");
  await expectRedirect(baseUrl, "/dashloc", "/login");
  await expectRedirect(baseUrl, "/indiamart", "/login");
  await expectRedirect(baseUrl, "/export-leads", "/login");
  await expectRedirect(baseUrl, "/imports", "/login");
  await expectRedirect(baseUrl, "/users", "/login");
  await expectRedirect(baseUrl, "/audit", "/login");
  await expectStatus(baseUrl, "/api/geography", 401);
  await expectStatusWithMethod(baseUrl, "/api/ai/dashboard", "POST", 401, "{}");
  await expectStatusWithMethod(
    baseUrl,
    "/api/ai/copilot",
    "POST",
    401,
    JSON.stringify({ message: "Which leads need follow-up today?" }),
  );
  await expectStatusWithMethod(
    baseUrl,
    "/api/ai/lead",
    "POST",
    401,
    JSON.stringify({ leadCode: "TEST-LEAD" }),
  );
  await expectSecurityHeaders(baseUrl, "/login");

  console.log("Smoke test passed.");
}

run().catch((error) => {
  console.error("Smoke test failed.");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
