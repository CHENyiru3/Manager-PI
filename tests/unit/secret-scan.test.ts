import { describe, it, expect } from "vitest";
import { scanValue, redactSecrets } from "../../src/services/secret-scan.js";

describe("secret-scan", () => {
  describe("scanValue", () => {
    it("marks simple strings as safe", () => {
      expect(scanValue("hello").safe).toBe(true);
    });

    it("detects AWS access keys", () => {
      const r = scanValue("AKIAIOSFODNN7EXAMPLE");
      expect(r.safe).toBe(false);
      expect(r.matches.some((m) => m.patternName === "aws-access-key")).toBe(true);
    });

    it("detects sensitive field names", () => {
      const r = scanValue("anyvalue", "password");
      expect(r.safe).toBe(false);
      expect(r.matches.some((m) => m.patternName === "sensitive-field-name")).toBe(true);
    });

    it("detects GitHub tokens", () => {
      const r = scanValue("ghp_1234567890abcdefghijklmnopqrstuvwxyzAB");
      expect(r.safe).toBe(false);
      expect(r.matches.some((m) => m.patternName === "github-token")).toBe(true);
    });

    it("detects JWT-like strings", () => {
      const r = scanValue(
        "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNvjL7DN7zFbj0gBhMpIBfDfDBfZicDGjFCTiDE",
      );
      expect(r.safe).toBe(false);
      expect(r.matches.some((m) => m.patternName === "jwt")).toBe(true);
    });

    it("detects private key headers", () => {
      const r = scanValue("-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA...");
      expect(r.safe).toBe(false);
    });

    it("recursively scans objects", () => {
      const r = scanValue({
        name: "test",
        credentials: { api_key: "AKIAIOSFODNN7EXAMPLE" },
      });
      expect(r.safe).toBe(false);
    });

    it("passes safe values", () => {
      const r = scanValue({ title: "My Task", priority: "P1", description: "Do the thing" });
      expect(r.safe).toBe(true);
    });

    it("passes numbers and booleans", () => {
      expect(scanValue(42).safe).toBe(true);
      expect(scanValue(true).safe).toBe(true);
      expect(scanValue(null).safe).toBe(true);
    });

    it("detects secrets in arrays", () => {
      const r = scanValue(["hello", "ghp_1234567890abcdefghijklmnopqrstuvwxyzAB"]);
      expect(r.safe).toBe(false);
    });
  });

  describe("redactSecrets", () => {
    it("redacts secret-like strings", () => {
      const result = redactSecrets("AKIAIOSFODNN7EXAMPLE");
      expect(result).toBe("[REDACTED]");
    });

    it("leaves safe strings unchanged", () => {
      const result = redactSecrets("safe value");
      expect(result).toBe("safe value");
    });

    it("redacts sensitive fields in objects", () => {
      const result = redactSecrets({
        name: "test",
        api_key: "not-even-a-pattern-match",
      });
      expect(result).toEqual({ name: "test", api_key: "[REDACTED]" });
    });

    it("recursively redacts nested objects", () => {
      const result = redactSecrets({
        config: { token: "AKIAIOSFODNN7EXAMPLE", safe: 42 },
      });
      expect(result).toEqual({
        config: { token: "[REDACTED]", safe: 42 },
      });
    });
  });
});
