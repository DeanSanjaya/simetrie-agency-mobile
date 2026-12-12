import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import type { Invoice } from "@/types";
import {
  escapeHtml,
  formatIndonesianDateLong,
  formatIndonesianDateSlash,
  formatRupiahPdf,
} from "./htmlUtils";

export interface InvoicePdfAssets {
  logoDataUri?: string | null;
  stampDataUri?: string | null;
  signatureDataUri?: string | null;
}

async function loadAssetAsDataUri(
  moduleId: number,
  mimeType: string,
): Promise<string | null> {
  try {
    const asset = Asset.fromModule(moduleId);
    await asset.downloadAsync();
    const uri = asset.localUri || asset.uri;
    if (!uri) return null;
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: "base64",
    });
    return `data:${mimeType};base64,${base64}`;
  } catch {
    return null;
  }
}

export function buildInvoicePdfHtml(
  invoice: Invoice,
  assets: InvoicePdfAssets = {},
): string {
  const isWorkOrder = invoice.documentType === "work_order";
  const titleLabel = isWorkOrder ? "WORK ORDER" : "INVOICE";
  const clientName = escapeHtml(invoice.client?.name || "Klien");
  const clientContact = escapeHtml(invoice.client?.contactName || "");
  const clientEmail = escapeHtml(invoice.client?.email || "");
  const docNumber = escapeHtml(invoice.invoiceNumber);
  const issueDateLong = escapeHtml(formatIndonesianDateLong(invoice.createdAt));
  const issueDateSlash = escapeHtml(formatIndonesianDateSlash(invoice.createdAt));
  const dueDateLong = invoice.dueDate
    ? escapeHtml(formatIndonesianDateLong(invoice.dueDate))
    : "-";

  const items =
    invoice.items && invoice.items.length > 0
      ? invoice.items
      : [
          {
            serviceName: invoice.service || "Layanan Agency",
            description: invoice.notes || "",
            quantity: 1,
            unitPrice: Number(invoice.amount || 0),
            subtotal: Number(invoice.amount || 0),
          },
        ];

  const rowsHtml = items
    .map((item, idx) => {
      const detailsHtml =
        Array.isArray(item.details) && item.details.length > 0
          ? `<ul style="margin:4px 0 0 16px;padding:0;font-size:11px;color:#475569;">${item.details
              .map((d) => {
                const txt = typeof d === "string" ? d : d.text;
                return `<li>${escapeHtml(txt)}</li>`;
              })
              .join("")}</ul>`
          : "";
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>
            <strong>${escapeHtml(item.serviceName)}</strong>
            ${item.description ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(item.description)}</div>` : ""}
            ${detailsHtml}
          </td>
          <td style="text-align:center;">${escapeHtml(item.quantity)}</td>
          <td style="text-align:right;">${escapeHtml(formatRupiahPdf(item.unitPrice))}</td>
          <td style="text-align:right;"><strong>${escapeHtml(formatRupiahPdf(item.subtotal))}</strong></td>
        </tr>
      `;
    })
    .join("");

  const subtotal = Number(invoice.subtotal ?? invoice.amount ?? 0);
  const discountAmount = Number(invoice.discountAmount ?? 0);
  const taxAmount = Number(invoice.taxAmount ?? 0);
  const totalAmount = Number(invoice.amount ?? 0);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #1e293b; padding: 28px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #20AACE; padding-bottom: 14px; margin-bottom: 20px; }
    .brand { font-size: 18px; font-weight: 800; color: #20AACE; }
    .doc-title { font-size: 22px; font-weight: 800; text-align: right; color: #0f172a; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 20px; }
    .box { width: 48%; }
    .label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th { background: #f1f5f9; text-align: left; padding: 8px; border: 1px solid #cbd5e1; font-size: 11px; }
    td { padding: 8px; border: 1px solid #cbd5e1; vertical-align: top; }
    .totals { width: 280px; margin-left: auto; border-collapse: collapse; }
    .totals td { border: none; padding: 4px 6px; }
    .totals .grand { border-top: 2px solid #0f172a; font-size: 14px; font-weight: 800; color: #20AACE; padding-top: 8px; }
    .footer { margin-top: 32px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="display:flex;align-items:center;gap:10px;">
      ${assets.logoDataUri ? `<img src="${assets.logoDataUri}" style="width:44px;height:44px;object-fit:contain;" />` : ""}
      <div>
        <div class="brand">PT. SIMETRI DIGITAL KREASI</div>
        <div>Simetrie Agency Management System</div>
      </div>
    </div>
    <div>
      <div class="doc-title">${titleLabel}</div>
      <div style="text-align:right;font-weight:700;">#${docNumber}</div>
    </div>
  </div>

  <div class="meta">
    <div class="box">
      <div class="label">Ditujukan Kepada</div>
      <div><strong>${clientName}</strong></div>
      ${clientContact ? `<div>UP: ${clientContact}</div>` : ""}
      ${clientEmail ? `<div>${clientEmail}</div>` : ""}
    </div>
    <div class="box" style="text-align:right;">
      <div class="label">Detail Dokumen</div>
      <div>Tanggal Terbit: ${issueDateLong} (${issueDateSlash})</div>
      <div>Jatuh Tempo: ${dueDateLong}</div>
      <div>Status: <strong>${escapeHtml(invoice.status)}</strong></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        <th>Layanan & Deskripsi</th>
        <th style="width:50px;text-align:center;">Qty</th>
        <th style="width:120px;text-align:right;">Harga Satuan</th>
        <th style="width:130px;text-align:right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td style="text-align:right;">${escapeHtml(formatRupiahPdf(subtotal))}</td></tr>
    ${discountAmount > 0 ? `<tr><td>Diskon</td><td style="text-align:right;">- ${escapeHtml(formatRupiahPdf(discountAmount))}</td></tr>` : ""}
    ${taxAmount > 0 ? `<tr><td>Pajak (${escapeHtml(invoice.taxPercent || 0)}%)</td><td style="text-align:right;">${escapeHtml(formatRupiahPdf(taxAmount))}</td></tr>` : ""}
    <tr class="grand"><td>TOTAL</td><td style="text-align:right;">${escapeHtml(formatRupiahPdf(totalAmount))}</td></tr>
  </table>

  ${invoice.notes ? `<div style="margin-top:12px;"><strong>Catatan:</strong> ${escapeHtml(invoice.notes)}</div>` : ""}

  <div style="margin-top:28px;display:flex;justify-content:flex-end;">
    <div style="text-align:center;width:200px;">
      <div>Hormat kami,</div>
      <div style="position:relative;height:70px;display:flex;align-items:center;justify-content:center;">
        ${assets.stampDataUri ? `<img src="${assets.stampDataUri}" style="position:absolute;width:64px;height:64px;object-fit:contain;opacity:0.75;" />` : ""}
        ${assets.signatureDataUri ? `<img src="${assets.signatureDataUri}" style="position:relative;width:110px;height:52px;object-fit:contain;" />` : ""}
      </div>
      <div style="border-top:1px solid #1e293b;padding-top:4px;font-weight:700;">PT. Simetri Digital Kreasi</div>
    </div>
  </div>

  <div class="footer">
    Dokumen ini diterbitkan secara resmi melalui Simetrie Agency Management System.
  </div>
</body>
</html>`;
}

export async function exportAndShareInvoicePdf(invoice: Invoice): Promise<void> {
  const [logoDataUri, stampDataUri, signatureDataUri] = await Promise.all([
    loadAssetAsDataUri(require("../../../assets/logo.webp"), "image/webp"),
    loadAssetAsDataUri(require("../../../assets/stamp.jpg"), "image/jpeg"),
    loadAssetAsDataUri(require("../../../assets/signature.png"), "image/png"),
  ]);
  const html = buildInvoicePdfHtml(invoice, {
    logoDataUri,
    stampDataUri,
    signatureDataUri,
  });
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: `Bagikan ${invoice.invoiceNumber}`,
    });
  } else {
    await Print.printAsync({ html });
  }
}
