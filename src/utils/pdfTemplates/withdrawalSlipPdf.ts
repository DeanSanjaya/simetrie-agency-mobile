import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import type { WalletWithdrawal } from "@/types";
import {
  escapeHtml,
  formatIndonesianDateLong,
  formatRupiahPdf,
} from "./htmlUtils";

export function buildWithdrawalSlipHtml(
  wd: WalletWithdrawal,
  fallbackUserName?: string,
  fallbackRole?: string,
): string {
  const employeeName = escapeHtml(
    wd.user?.name || wd.accountHolder || fallbackUserName || "Karyawan",
  );
  const role = escapeHtml(wd.user?.role || fallbackRole || "");
  const employeeDisplay = role ? `${employeeName} (${role})` : employeeName;
  const formattedDate = escapeHtml(formatIndonesianDateLong(wd.createdAt));

  const cleanBank = String(wd.bankName || "MANDIRI").trim().toUpperCase();
  const bankLabel = cleanBank.startsWith("BANK ") ? cleanBank : `BANK ${cleanBank}`;
  const bankLine = escapeHtml(
    `${bankLabel} a.n ${wd.accountHolder.trim()} ${wd.accountNumber.trim()}`,
  );

  const items = Array.isArray(wd.projectItems)
    ? wd.projectItems.filter((i) => i && i.projectName)
    : [];

  const itemsRows = items
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>
          <strong>${escapeHtml(item.projectName)}</strong>
          ${item.clientName ? `<div style="font-size:11px;color:#475569;">Klien: ${escapeHtml(item.clientName)}</div>` : ""}
        </td>
        <td style="text-align:center;">${item.bonusPercentage != null ? `${escapeHtml(item.bonusPercentage)}%` : "-"}</td>
        <td style="text-align:right;"><strong>${escapeHtml(formatRupiahPdf(item.bonusAmount))}</strong></td>
      </tr>
    `,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #111; padding: 28px; font-size: 12px; }
    .header-box { border: 1.5px solid #111; padding: 12px; text-align: center; margin-bottom: 18px; }
    .header-title { font-size: 13px; font-weight: 800; margin-bottom: 4px; }
    .company { font-size: 13px; font-weight: 800; text-decoration: underline; }
    table.kv { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    table.kv td { padding: 5px 4px; vertical-align: top; }
    table.items { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    table.items th, table.items td { border: 1px solid #111; padding: 7px; }
    table.items th { background: #f1f5f9; text-align: left; font-size: 11px; }
    .total-box { border: 1.5px solid #111; padding: 10px 14px; display: flex; justify-content: space-between; font-size: 14px; font-weight: 800; margin-bottom: 24px; }
    .sign-grid { display: flex; justify-content: space-between; margin-top: 32px; text-align: center; }
    .sign-col { width: 42%; }
    .sign-line { margin-top: 56px; border-top: 1px solid #111; padding-top: 4px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header-box">
    <div class="header-title">FORM PENCAIRAN FEE PROJECT ACHMAD AND ASSOCIATES GROUP</div>
    <div class="company">PT. SIMETRI DIGITAL KREASI (SIMETRIE)</div>
  </div>

  <table class="kv">
    <tr><td style="width:150px;">Tanggal Pengajuan</td><td style="width:16px;">:</td><td>${formattedDate}</td></tr>
    <tr><td>Nama Penerima</td><td>:</td><td><strong>${employeeDisplay}</strong></td></tr>
    <tr><td>Metode & Rekening</td><td>:</td><td>${escapeHtml(wd.paymentMethod)} — ${bankLine}</td></tr>
    <tr><td>Status</td><td>:</td><td><strong>${escapeHtml(wd.status)}</strong></td></tr>
    ${wd.notes ? `<tr><td>Catatan</td><td>:</td><td>${escapeHtml(wd.notes)}</td></tr>` : ""}
  </table>

  ${
    items.length > 0
      ? `
    <table class="items">
      <thead>
        <tr>
          <th style="width:36px;text-align:center;">No</th>
          <th>Proyek</th>
          <th style="width:70px;text-align:center;">Persentase</th>
          <th style="width:140px;text-align:right;">Nominal Fee</th>
        </tr>
      </thead>
      <tbody>${itemsRows}</tbody>
    </table>`
      : ""
  }

  <div class="total-box">
    <span>TOTAL PENCAIRAN</span>
    <span>${escapeHtml(formatRupiahPdf(wd.amount))}</span>
  </div>

  <div class="sign-grid">
    <div class="sign-col">
      <div>Pemohon,</div>
      <div class="sign-line">${employeeName}</div>
    </div>
    <div class="sign-col">
      <div>Mengetahui / Finance,</div>
      <div class="sign-line">${escapeHtml(wd.processedBy?.name || "Admin / Finance")}</div>
    </div>
  </div>
</body>
</html>`;
}

export async function exportAndShareWithdrawalSlipPdf(
  wd: WalletWithdrawal,
  fallbackUserName?: string,
  fallbackRole?: string,
): Promise<void> {
  const html = buildWithdrawalSlipHtml(wd, fallbackUserName, fallbackRole);
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: "Slip Pencairan Fee Project",
    });
  } else {
    await Print.printAsync({ html });
  }
}
