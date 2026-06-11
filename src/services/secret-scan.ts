// Patterns that suggest a value may contain a secret
const SECRET_PATTERNS: { name: string; pattern: RegExp }[] = [
  { name: "aws-access-key", pattern: /AKIA[0-9A-Z]{16}/ },
  { name: "aws-secret-key", pattern: /(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/ },
  { name: "github-token", pattern: /gh[pousr]_[A-Za-z0-9_]{36,}/ },
  { name: "jwt", pattern: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { name: "private-key-header", pattern: /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/ },
  { name: "api-key-literal", pattern: /(api[-_]?key|apikey|secret|token|password|passwd|auth)\s*[:=]\s*['"][^'"]+['"]/i },
  { name: "slack-token", pattern: /xox[baprs]-[0-9]{10,}-[0-9]{10,}-[A-Za-z0-9]{24,}/ },
  { name: "discord-token", pattern: /[MN][A-Za-z\d]{23}\.[\w-]{6}\.[\w-]{27}/ },
];

const SENSITIVE_FIELD_NAMES = new Set([
  "password", "passwd", "secret", "token", "api_key", "apikey",
  "access_key", "private_key", "privatekey", "credential", "auth",
]);

export interface ScanResult {
  safe: boolean;
  matches: { fieldOrKey: string; patternName: string }[];
}

export function scanValue(value: unknown, fieldName?: string): ScanResult {
  const matches: { fieldOrKey: string; patternName: string }[] = [];

  // Check field name
  if (fieldName && SENSITIVE_FIELD_NAMES.has(fieldName.toLowerCase())) {
    matches.push({ fieldOrKey: fieldName, patternName: "sensitive-field-name" });
  }

  // Check string values against secret patterns
  if (typeof value === "string" && value.length > 0) {
    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(value)) {
        matches.push({ fieldOrKey: fieldName ?? "(value)", patternName: name });
      }
    }
  }

  // Recursively scan objects
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const inner = scanValue(v, k);
      matches.push(...inner.matches);
    }
  }

  // Scan array elements
  if (Array.isArray(value)) {
    for (const item of value) {
      const inner = scanValue(item, fieldName);
      matches.push(...inner.matches);
    }
  }

  return { safe: matches.length === 0, matches };
}

export function redactSecrets(value: unknown): unknown {
  if (typeof value === "string") {
    for (const { pattern } of SECRET_PATTERNS) {
      if (pattern.test(value)) {
        return "[REDACTED]";
      }
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(redactSecrets);
  }

  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = SENSITIVE_FIELD_NAMES.has(k.toLowerCase())
        ? "[REDACTED]"
        : redactSecrets(v);
    }
    return result;
  }

  return value;
}
