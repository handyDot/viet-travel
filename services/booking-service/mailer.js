import {
  createTransporter,
  isTestEmailAddress,
  escapeHtml,
  renderBambooEmailLayout,
} from '../shared/mailer.js';

function formatVND(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(amount) || 0);
}

function normalizeTicketItems(order) {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items.map((item) => {
      const quantity = Number(item.quantity || 1);
      const unitPrice = Number(item.unitPrice || item.price || 0);
      const subtotal = Number(item.subtotal || unitPrice * quantity);
      const checkInDate = item.checkInDate
        ? String(item.checkInDate).split('T')[0]
        : order.bookingDate || '';
      return {
        name: item.itemName || order.tourTitle || 'Dịch vụ du lịch BambooTravel',
        quantity,
        subtotal,
        checkInDate,
      };
    });
  }

  return [
    {
      name: order.tourTitle || order.notes || 'Dịch vụ du lịch BambooTravel',
      quantity: Number(order.guests || 1),
      subtotal: Number(order.totalAmount || order.totalPrice || 0),
      checkInDate: order.bookingDate || '',
    },
  ];
}

/**
 * Gửi email vé điện tử xác nhận đơn hàng tới khách hàng qua Gmail OAuth2.
 */
export async function sendETicketEmail({ toEmail, order }) {
  const emailUser = process.env.EMAIL_USER;
  const orderId = order.id || order.orderCode || '';
  const customerName = order.customerName || toEmail.split('@')[0];
  const customerPhone = order.customerPhone || 'Chưa cập nhật';
  const totalText = formatVND(order.totalAmount || order.totalPrice);
  const items = normalizeTicketItems(order);

  if (isTestEmailAddress(toEmail)) {
    console.log(
      `[Mailer Test Mode] Bỏ qua gửi SMTP vé điện tử cho môi trường test: "${toEmail}" (Đơn ${orderId})`,
    );
    return {
      success: true,
      simulated: true,
      messageId: 'mock-eticket-message-id',
    };
  }

  const itemRowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f3efe7;color:#221f1b;">
          <div style="font-weight:600;">${escapeHtml(item.name)}</div>
          ${
            item.checkInDate
              ? `<div style="font-size:12px;color:#7e7566;margin-top:2px;">Ngày đi / nhận: ${escapeHtml(item.checkInDate)}</div>`
              : ''
          }
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #f3efe7;text-align:center;color:#5f574b;white-space:nowrap;">
          ${item.quantity}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f3efe7;text-align:right;font-weight:700;color:#221f1b;white-space:nowrap;">
          ${escapeHtml(formatVND(item.subtotal))}
        </td>
      </tr>`,
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 16px;color:#221f1b;">
      Xin chào <strong>${escapeHtml(customerName)}</strong>, đơn đặt chỗ của bạn đã được xác nhận.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background-color:#faf8f4;border:1px solid #e7e0d4;border-radius:10px;margin-bottom:18px;">
      <tr>
        <td style="padding:12px 16px;font-size:13px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            <tr>
              <td style="padding:3px 0;color:#7e7566;">Mã vé</td>
              <td style="padding:3px 0;text-align:right;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:800;color:#25412e;">${escapeHtml(orderId)}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#7e7566;">Khách hàng</td>
              <td style="padding:3px 0;text-align:right;font-weight:600;color:#221f1b;">${escapeHtml(customerName)} · ${escapeHtml(customerPhone)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:13px;margin-bottom:16px;">
      <thead>
        <tr>
          <th style="padding:0 0 8px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7e7566;border-bottom:1px solid #e7e0d4;">Dịch vụ</th>
          <th style="padding:0 8px 8px;text-align:center;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7e7566;border-bottom:1px solid #e7e0d4;">SL</th>
          <th style="padding:0 0 8px;text-align:right;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#7e7566;border-bottom:1px solid #e7e0d4;">Thành tiền</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="2" style="padding:14px 0 0;font-weight:700;color:#4a433a;">Tổng đã thanh toán</td>
          <td style="padding:14px 0 0;text-align:right;font-size:17px;font-weight:800;color:#25412e;white-space:nowrap;">${escapeHtml(totalText)}</td>
        </tr>
      </tfoot>
    </table>

    <p style="margin:0;font-size:12px;color:#7e7566;">
      Xuất trình mã <strong style="color:#221f1b;">${escapeHtml(orderId)}</strong> khi nhận phòng hoặc làm thủ tục khởi hành.
    </p>
  `;

  const htmlContent = renderBambooEmailLayout({
    title: `Vé điện tử ${orderId}`,
    badge: 'Đã xác nhận',
    heading: `Vé điện tử #${orderId}`,
    bodyHtml,
    footerNote: '© 2026 BambooTravel · Hotline 1800 646 888',
  });

  const itemsText = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (SL: ${item.quantity}${item.checkInDate ? `, Ngày: ${item.checkInDate}` : ''}) - ${formatVND(item.subtotal)}`,
    )
    .join('\n');

  const textContent = [
    `Xin chào ${customerName},`,
    `Vé điện tử #${orderId} — Đã xác nhận`,
    `Khách hàng: ${customerName} (${customerPhone})`,
    `Chi tiết dịch vụ:\n${itemsText}`,
    `Tổng đã thanh toán: ${totalText}`,
    `Xuất trình mã ${orderId} khi làm thủ tục nhận phòng hoặc khởi hành.`,
  ].join('\n\n');

  try {
    const transporter = await createTransporter();
    if (!transporter) {
      return {
        success: false,
        error: 'Chưa cấu hình dịch vụ gửi email.',
      };
    }

    const info = await transporter.sendMail({
      from: `"BambooTravel" <${emailUser}>`,
      to: toEmail,
      subject: `[BambooTravel] Vé điện tử xác nhận đơn hàng ${orderId}`,
      text: textContent,
      html: htmlContent,
    });

    console.log(
      `[Mailer] Đã gửi vé điện tử đơn ${orderId} tới "${toEmail}" (MessageID: ${info.messageId})`,
    );
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(
      `[Mailer] Gửi vé điện tử đơn ${orderId} thất bại:`,
      err.message,
    );
    return { success: false, error: err.message };
  }
}
