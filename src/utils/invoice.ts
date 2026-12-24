import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { APP_NAME, ENV } from '@/constants/config';
import { getDeliveryMethod } from '@/constants/commerce';
import type { Order } from '@/types';

import { formatAddressLines } from './address';
import { formatDate, formatPhone, formatPrice } from './format';
import { describeVariants } from './product';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);

function row(label: string, value: string, options: { strong?: boolean; tone?: 'green' } = {}) {
  const style = [options.strong ? 'font-weight:700;font-size:14px' : '', options.tone === 'green' ? 'color:#15803D' : '']
    .filter(Boolean)
    .join(';');
  return `<tr><td style="${style}">${escapeHtml(label)}</td><td class="num" style="${style}">${escapeHtml(value)}</td></tr>`;
}

/** Builds a printable tax invoice for an order. All user-provided text is escaped. */
export function buildInvoiceHtml(order: Order): string {
  const { pricing, address } = order;
  const items = order.items
    .map((item) => {
      const variants = describeVariants(item.variants);
      return `<tr>
        <td><div class="item">${escapeHtml(item.title)}</div><div class="muted">${escapeHtml(item.brand)}${variants ? ` · ${escapeHtml(variants)}` : ''}</div></td>
        <td class="num">${item.quantity}</td>
        <td class="num">${escapeHtml(formatPrice(item.price))}</td>
        <td class="num">${escapeHtml(formatPrice(item.price * item.quantity))}</td>
      </tr>`;
    })
    .join('');

  const summary = [
    row(`Item total (${pricing.itemCount})`, formatPrice(pricing.subtotal)),
    pricing.couponDiscount > 0
      ? row(`Coupon${pricing.couponCode ? ` (${pricing.couponCode})` : ''}`, `- ${formatPrice(pricing.couponDiscount)}`, { tone: 'green' })
      : '',
    row(`Delivery (${getDeliveryMethod(order.deliveryMethod).title})`, pricing.deliveryFeeWaived ? 'FREE' : formatPrice(pricing.deliveryFee)),
    row('GST', formatPrice(pricing.tax)),
    row('Grand total', formatPrice(pricing.total), { strong: true }),
  ].join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #171A30; margin: 0; padding: 32px; font-size: 12px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #5B3DF5; padding-bottom: 16px; }
  .brand { font-size: 24px; font-weight: 800; color: #5B3DF5; }
  .title { font-size: 18px; font-weight: 700; text-align: right; }
  .muted { color: #6B7085; font-size: 11px; margin-top: 2px; }
  .grid { display: flex; gap: 24px; margin: 20px 0; }
  .grid > div { flex: 1; }
  h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #6B7085; margin: 0 0 6px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; color: #6B7085; border-bottom: 1px solid #E4E6EF; padding: 8px 4px; }
  td { padding: 8px 4px; border-bottom: 1px solid #F0F1F6; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; }
  .item { font-weight: 600; }
  .summary { width: 50%; margin-left: auto; margin-top: 16px; }
  .footer { margin-top: 32px; color: #6B7085; font-size: 10px; text-align: center; }
</style></head>
<body>
  <div class="header">
    <div><div class="brand">${APP_NAME}</div><div class="muted">${escapeHtml(ENV.supportEmail)} · ${escapeHtml(ENV.supportPhone)}</div></div>
    <div><div class="title">Tax Invoice</div><div class="muted">Order ${escapeHtml(order.orderNumber)}</div><div class="muted">Placed on ${escapeHtml(formatDate(order.placedAt, 'long'))}</div></div>
  </div>
  <div class="grid">
    <div><h3>Ship to</h3><div class="item">${escapeHtml(address.fullName)}</div>${formatAddressLines(address)
      .map((line) => `<div>${escapeHtml(line)}</div>`)
      .join('')}<div>${escapeHtml(formatPhone(address.phone))}</div></div>
    <div><h3>Payment</h3><div class="item">${escapeHtml(order.payment.label)}</div>${
      order.payment.transactionId ? `<div class="muted">Transaction ${escapeHtml(order.payment.transactionId)}</div>` : ''
    }</div>
  </div>
  <table>
    <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>
    <tbody>${items}</tbody>
  </table>
  <table class="summary"><tbody>${summary}</tbody></table>
  <div class="footer">Prices exclude GST unless stated. GST is charged at the applicable slab rate on the discounted price.<br />This is a computer generated invoice and does not need a signature.</div>
</body></html>`;
}

/** Renders the invoice to a PDF and opens the share sheet (or the print dialog on web). */
export async function shareInvoice(order: Order): Promise<void> {
  const html = buildInvoiceHtml(order);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  // A4 at 72 PPI.
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  // Give the PDF a readable name for the share sheet and Files app.
  const pdf = new File(Paths.cache, `Invoice-${order.orderNumber}.pdf`);
  await new File(uri).move(pdf, { overwrite: true });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(pdf.uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: `Invoice ${order.orderNumber}`,
    });
  } else {
    await Print.printAsync({ uri: pdf.uri });
  }
}
