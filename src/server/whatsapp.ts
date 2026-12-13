export interface WhatsAppBookingAlertPayload {
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  deliveryMode: string;
  deliveryArea: string;
  deliveryAddress: string;
  notes: string;
  items: { titleSnapshot: string; unitPriceInr: number; quantity: number }[];
  subtotalInr: number;
  deliveryChargeInr: number;
  totalAmountInr: number;
  expiresAt: Date;
  fallbackOwnerPhone?: string;
}

function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function isWhatsAppCloudConfigured(): boolean {
  return Boolean(
    process.env['WHATSAPP_ACCESS_TOKEN']?.trim() &&
      process.env['WHATSAPP_PHONE_NUMBER_ID']?.trim(),
  );
}

export async function sendWhatsAppBookingAlert(
  payload: WhatsAppBookingAlertPayload,
): Promise<{ sent: boolean; reason?: string }> {
  const accessToken = process.env['WHATSAPP_ACCESS_TOKEN']?.trim();
  const phoneNumberId = process.env['WHATSAPP_PHONE_NUMBER_ID']?.trim();
  const rawRecipient =
    process.env['WHATSAPP_OWNER_TO']?.trim() || payload.fallbackOwnerPhone || '';
  const toDigits = normalizeWhatsAppDigits(rawRecipient);

  if (!accessToken || !phoneNumberId || !toDigits) {
    return { sent: false, reason: 'not_configured' };
  }

  const lines = [
    `New Booking — Chandhamama Sarees & Dresses`,
    `Booking Ref: ${payload.bookingRef}`,
    `Customer: ${payload.customerName}`,
    `Phone: ${payload.customerPhone}`,
    `Mode: ${payload.deliveryMode}${payload.deliveryArea ? ` (${payload.deliveryArea})` : ''}`,
    payload.deliveryAddress ? `Address: ${payload.deliveryAddress}` : null,
    ``,
    `Items:`,
    ...payload.items.map(
      (item) =>
        `• ${item.titleSnapshot} x ${item.quantity} = ₹${(item.unitPriceInr * item.quantity).toLocaleString('en-IN')}`,
    ),
    ``,
    `Subtotal: ₹${payload.subtotalInr.toLocaleString('en-IN')}`,
    `Delivery Charge: ₹${payload.deliveryChargeInr.toLocaleString('en-IN')}`,
    `Total: ₹${payload.totalAmountInr.toLocaleString('en-IN')}`,
    `24h Hold Expires: ${payload.expiresAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`,
    payload.notes ? `Notes: ${payload.notes}` : null,
  ].filter((line): line is string => line !== null);

  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'text',
          text: {
            body: lines.join('\n'),
          },
        }),
      },
    );

    if (!response.ok) {
      const text = await response.text();
      console.error('WhatsApp Cloud API error:', response.status, text);
      return { sent: false, reason: `http_${response.status}` };
    }

    return { sent: true };
  } catch (error) {
    console.error('Failed to send WhatsApp alert:', error);
    return { sent: false, reason: 'network_error' };
  }
}
