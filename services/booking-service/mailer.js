import { createTransporter, isTestEmailAddress } from '../shared/mailer.js';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
        <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-weight: 600;">
          ${escapeHtml(item.name)}
          ${
            item.checkInDate
              ? `<div style="font-size: 12px; font-weight: 400; color: #64748b; margin-top: 2px;">Ngày sử dụng / khởi hành: ${escapeHtml(item.checkInDate)}</div>`
              : ''
          }
        </td>
        <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #334155;">
          ${item.quantity}
        </td>
        <td style="padding: 12px 10px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #0f172a; font-weight: 700;">
          ${escapeHtml(formatVND(item.subtotal))}
        </td>
      </tr>`,
    )
    .join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vé điện tử xác nhận ${escapeHtml(orderId)}</title>
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fb; margin: 0; padding: 24px 12px; color: #1e293b;">
      <div style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
        <div style="background: linear-gradient(135deg, #005baa 0%, #003c73 100%); padding: 32px 28px; text-align: center; color: #ffffff;">
          <div style="display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.16); border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #fef08a; margin-bottom: 10px;">
            Vé điện tử xác nhận
          </div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 800;">BambooTravel</h1>
          <p style="margin: 8px 0 0; font-size: 13px; color: #bae6fd;">
            Xác nhận đặt chỗ và thanh toán thành công
          </p>
        </div>

        <div style="padding: 28px;">
          <p style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #0f172a;">
            Xin chào ${escapeHtml(customerName)},
          </p>
          <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">
            Cảm ơn bạn đã tin tưởng lựa chọn BambooTravel. Dưới đây là thông tin vé điện tử cho đơn đặt chỗ đã được xác nhận của bạn.
          </p>

          <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
            <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 4px 0; color: #475569;">Mã vé / Mã đơn:</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 800; color: #005baa; font-family: 'Courier New', monospace;">
                  ${escapeHtml(orderId)}
                </td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569;">Khách hàng:</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 700; color: #0f172a;">
                  ${escapeHtml(customerName)}
                </td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569;">Số điện thoại:</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 600; color: #0f172a;">
                  ${escapeHtml(customerPhone)}
                </td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569;">Trạng thái:</td>
                <td style="padding: 4px 0; text-align: right; font-weight: 800; color: #047857;">
                  Đã xác nhận
                </td>
              </tr>
            </table>
          </div>

          <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 18px;">
            <thead>
              <tr style="background-color: #f8fafc;">
                <th style="padding: 10px; text-align: left; color: #475569; border-bottom: 1px solid #cbd5e1;">Dịch vụ</th>
                <th style="padding: 10px; text-align: center; color: #475569; border-bottom: 1px solid #cbd5e1;">SL</th>
                <th style="padding: 10px; text-align: right; color: #475569; border-bottom: 1px solid #cbd5e1;">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              ${itemRowsHtml}
            </tbody>
          </table>

          <div style="display: flex; justify-content: space-between; align-items: center; background-color: #f8fafc; border-radius: 12px; padding: 14px 16px; border: 1px solid #e2e8f0; margin-bottom: 20px;">
            <span style="font-size: 13px; font-weight: 700; color: #475569;">Tổng tiền đã thanh toán</span>
            <span style="font-size: 17px; font-weight: 800; color: #005baa;">${escapeHtml(totalText)}</span>
          </div>

          <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #64748b;">
            Vui lòng lưu lại mã vé <strong>${escapeHtml(orderId)}</strong> và xuất trình email này khi làm thủ tục nhận phòng hoặc khởi hành.
          </p>
        </div>

        <div style="background-color: #f8fafc; padding: 20px 28px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0 0 4px;">BambooTravel - Đồng hành cùng mọi hành trình của bạn</p>
          <p style="margin: 0;">Email được gửi tự động từ hệ thống, vui lòng không phản hồi trực tiếp.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const itemsText = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (SL: ${item.quantity}${item.checkInDate ? `, Ngày: ${item.checkInDate}` : ''}) - ${formatVND(item.subtotal)}`,
    )
    .join('\n');

  const textContent = `
Xin chào ${customerName},

Cảm ơn bạn đã đặt dịch vụ tại BambooTravel. Dưới đây là thông tin vé điện tử của bạn:

Mã vé / Mã đơn: ${orderId}
Khách hàng: ${customerName}
Số điện thoại: ${customerPhone}
Trạng thái: Đã xác nhận

Chi tiết dịch vụ:
${itemsText}

Tổng tiền đã thanh toán: ${totalText}

Vui lòng xuất trình mã vé ${orderId} khi làm thủ tục nhận phòng hoặc khởi hành.

Trân trọng,
BambooTravel
  `.trim();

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
