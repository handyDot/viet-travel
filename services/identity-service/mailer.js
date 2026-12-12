import {
  getOAuth2Client,
  createTransporter,
  isTestEmailAddress,
  escapeHtml,
  renderBambooEmailLayout,
} from '../shared/mailer.js';

export { getOAuth2Client, createTransporter };

/**
 * Gửi email đặt lại mật khẩu tối giản với mã OTP 6 chữ số thương hiệu BambooTravel.
 */
export async function sendPasswordResetEmail({ toEmail, fullName, token }) {
  const displayName = fullName || toEmail.split('@')[0];
  const emailUser = process.env.EMAIL_USER;

  // Bỏ qua gửi thư thật trong môi trường test tự động để tránh Google gửi email báo lỗi Mail Delivery Subsystem
  const isTestEmail = isTestEmailAddress(toEmail);

  if (isTestEmail) {
    console.log(`🧪 [Mailer Test Mode] Bỏ qua gửi SMTP thật cho môi trường test: "${toEmail}"`);
    console.log(`🔑 [OTP Code Test] ${token}`);
    return { success: true, simulated: true, token, messageId: 'mock-test-message-id' };
  }

  console.log(`📧 [Mailer] Bắt đầu chuẩn bị gửi email chứa mã OTP đặt lại mật khẩu tới "${toEmail}"...`);

  const bodyHtml = `
    <p style="margin:0 0 12px;color:#221f1b;">Xin chào <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 20px;">Nhập mã OTP bên dưới để đặt lại mật khẩu cho tài khoản <strong>${escapeHtml(toEmail)}</strong>:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:0 0 20px;">
      <tr>
        <td align="center" style="padding:18px 16px;background-color:#faf8f4;border:1px solid #c5d7c8;border-radius:10px;">
          <span style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#1f3627;">${escapeHtml(token)}</span>
        </td>
      </tr>
    </table>
    <p style="margin:0;font-size:13px;color:#7e7566;">Mã có hiệu lực trong <strong>10 phút</strong>. Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.</p>
  `;

  const htmlContent = renderBambooEmailLayout({
    title: 'Mã OTP đặt lại mật khẩu BambooTravel',
    badge: 'Bảo mật',
    heading: 'Mã xác thực đặt lại mật khẩu',
    bodyHtml,
    footerNote: '© 2026 BambooTravel · Email tự động, vui lòng không phản hồi.',
  });

  const textContent = [
    `Xin chào ${displayName},`,
    `Mã OTP đặt lại mật khẩu cho tài khoản ${toEmail}: ${token}`,
    'Mã có hiệu lực trong 10 phút. Nếu không phải bạn yêu cầu, vui lòng bỏ qua email này.',
  ].join('\n\n');

  try {
    const transporter = await createTransporter();
    if (!transporter) {
      console.warn(`⚠️ [Mailer] Không thể tạo Transporter. Tiếp tục mô phỏng hiển thị OTP:`);
      console.log(`🔑 [OTP Code Mô phỏng] ${token}`);
      return { success: false, simulated: true, token };
    }

    const info = await transporter.sendMail({
      from: `"BambooTravel Security" <${emailUser}>`,
      to: toEmail,
      subject: '[BambooTravel] Mã xác thực OTP đặt lại mật khẩu (Hiệu lực 10 phút)',
      text: textContent,
      html: htmlContent
    });

    console.log(`✅ [Mailer] ĐÃ GỬI EMAIL THÀNH CÔNG tới "${toEmail}"! (MessageID: ${info.messageId})`);
    return { success: true, messageId: info.messageId, token };
  } catch (err) {
    console.error(`❌ [Mailer] Gửi email qua Gmail OAuth2 thất bại:`, err.message);
    console.log(`🔑 [OTP Code Fallback] ${token}`);
    return { success: false, error: err.message, token };
  }
}

