jest.mock("expo-print", () => ({
  printToFileAsync: jest.fn(async () => ({ uri: "file:///mock.pdf" })),
  printAsync: jest.fn(async () => undefined),
}));

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

jest.mock("expo-asset", () => ({
  Asset: {
    fromModule: jest.fn(() => ({
      downloadAsync: jest.fn(async () => undefined),
      localUri: null,
      uri: null,
    })),
  },
}));

jest.mock("expo-file-system/legacy", () => ({
  readAsStringAsync: jest.fn(async () => ""),
}));

import { buildInvoicePdfHtml } from "../utils/pdfTemplates/invoicePdf";
import { buildWithdrawalSlipHtml } from "../utils/pdfTemplates/withdrawalSlipPdf";
import type { Invoice, WalletWithdrawal } from "../types";

describe("PDF template HTML escaping", () => {
  test("buildInvoicePdfHtml escapes malicious script payloads", () => {
    const invoice: Invoice = {
      id: "inv-1",
      invoiceNumber: 'INV/<script>alert("x")</script>',
      clientId: "c-1",
      client: {
        id: "c-1",
        name: '<img src=x onerror="alert(1)">',
      },
      amount: 2500000,
      status: "Pending",
      notes: '<svg onload="alert(2)">',
    };

    const html = buildInvoicePdfHtml(invoice);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<svg onload");
    expect(html).toContain("&lt;script&gt;");
  });

  test("buildWithdrawalSlipHtml escapes malicious employee and note payloads", () => {
    const wd: WalletWithdrawal = {
      id: "wd-1",
      walletId: 1,
      userId: "u-1",
      user: {
        id: "u-1",
        name: '<b>Hacker</b><script>evil()</script>',
        email: "a@b.com",
        role: "Talent",
      },
      amount: 1000000,
      paymentMethod: "Transfer Bank",
      bankName: "Mandiri",
      accountNumber: "123456",
      accountHolder: "Test User",
      notes: '"><script>alert(9)</script>',
      status: "Pending",
      createdAt: "2026-12-01T10:00:00.000Z",
    };

    const html = buildWithdrawalSlipHtml(wd);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;evil()&lt;&#x2F;script&gt;");
  });
});
