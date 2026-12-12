import {
  formatDate,
  formatRupiah,
  getAssetUrl,
  getInitials,
} from "../utils/formatters";
import { isSafeExternalUrl } from "../utils/safeLinking";
import { escapeHtml } from "../utils/pdfTemplates/htmlUtils";

describe("formatters & security utilities", () => {
  test("formatRupiah formats positive and fallback values", () => {
    expect(formatRupiah(1500000)).toContain("1.500.000");
    expect(formatRupiah(null)).toBe("Rp 0");
  });

  test("formatDate handles empty and invalid dates", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatDate("2026-11-18")).toContain("2026");
  });

  test("getAssetUrl preserves absolute URLs and prefixes relative paths", () => {
    expect(getAssetUrl("")).toBe("");
    expect(getAssetUrl("https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png",
    );
    expect(getAssetUrl("/uploads/avatar.png")).toMatch(/\/uploads\/avatar\.png$/);
  });

  test("getInitials extracts up to 2 uppercase initials", () => {
    expect(getInitials("Dean Sanjaya")).toBe("DS");
    expect(getInitials(null)).toBe("U");
  });

  test("isSafeExternalUrl blocks dangerous schemes", () => {
    expect(isSafeExternalUrl("https://example.com/file.pdf")).toBe(true);
    expect(isSafeExternalUrl("http://localhost:4000/uploads/a.png")).toBe(true);
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUrl("file:///etc/passwd")).toBe(false);
    expect(isSafeExternalUrl("tel:+628123456")).toBe(false);
    expect(isSafeExternalUrl("tel:+628123456", { allowTel: true })).toBe(true);
    expect(isSafeExternalUrl("mailto:test@example.com", { allowMailto: true })).toBe(true);
  });

  test("escapeHtml neutralizes HTML/XSS payloads", () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;",
    );
    expect(escapeHtml(null)).toBe("");
  });
});
