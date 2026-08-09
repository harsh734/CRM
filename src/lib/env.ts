function getValue(key: string) {
  return process.env[key]?.trim();
}

function trimTrailingSlashes(value: string) {
  return value.replace(/\/+$/, "");
}

function isLocalHost(value: string) {
  return (
    value.includes("localhost") ||
    value.includes("127.0.0.1") ||
    value.includes("0.0.0.0")
  );
}

export function getOptionalEnv(key: string) {
  return getValue(key) ?? null;
}

export function requireEnv(key: string) {
  const value = getValue(key);
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function getAppBaseUrl(headerList?: Headers) {
  const configuredUrl = getOptionalEnv("NEXT_PUBLIC_APP_URL") ?? getOptionalEnv("APP_URL");

  if (configuredUrl) {
    return trimTrailingSlashes(configuredUrl);
  }

  const vercelUrl = getOptionalEnv("VERCEL_URL");
  if (vercelUrl) {
    return `https://${trimTrailingSlashes(vercelUrl.replace(/^https?:\/\//, ""))}`;
  }

  const originHeader = headerList?.get("origin");
  if (originHeader) {
    return trimTrailingSlashes(originHeader);
  }

  const refererHeader = headerList?.get("referer");
  if (refererHeader) {
    try {
      const refererUrl = new URL(refererHeader);
      return trimTrailingSlashes(refererUrl.origin);
    } catch {
      // Ignore malformed referer and continue to host-based detection.
    }
  }

  const host = headerList?.get("x-forwarded-host") ?? headerList?.get("host");

  if (host) {
    const protocol =
      headerList?.get("x-forwarded-proto") ??
      (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

    return `${protocol}://${host}`;
  }

  return configuredUrl && !isLocalHost(configuredUrl)
    ? trimTrailingSlashes(configuredUrl)
    : "http://127.0.0.1:3000";
}

export function getSupabaseConfig() {
  return {
    url: requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    serviceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
  };
}
