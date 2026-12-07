import {
  getOAuth2Client,
  createTransporter,
  isTestEmailAddress,
} from '../shared/mailer.js';

export { getOAuth2Client, createTransporter };

/**
 * Gửi email đặt lại mật khẩu với giao diện HTML thương hiệu BambooTravel (chỉ chứa mã OTP)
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

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Mã OTP đặt lại mật khẩu BambooTravel</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fb; margin: 0; padding: 0; color: #1e293b; }
        .wrapper { max-width: 600px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #005baa 0%, #003c73 100%); padding: 36px 30px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
        .header p { margin: 8px 0 0; font-size: 14px; color: #bae6fd; }
        .badge { display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.15); border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #fef08a; margin-bottom: 10px; }
        .content { padding: 32px 30px; line-height: 1.6; font-size: 14px; }
        .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .footer { background-color: #f8fafc; padding: 24px 30px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .footer a { color: #005baa; text-decoration: none; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <div class="badge">Bảo mật tài khoản</div>
          <h1>BambooTravel Travel</h1>
          <p>Hệ thống Đặt Tour Du Lịch & Khách Sạn Trực Tuyến</p>
        </div>
        
        <div class="content">
          <p class="greeting">Xin chào ${displayName},</p>
          <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản BambooTravel liên kết với email <strong>${toEmail}</strong>.</p>
          
          <p style="margin-bottom: 8px;">Mã xác thực <strong>OTP</strong> của bạn để nhập vào giao diện là:</p>
          
          <div style="text-align: center; margin: 24px 0;">
            <div style="display: inline-block; background: #eff6ff; border: 2px dashed #005baa; border-radius: 12px; padding: 14px 28px; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #005baa; font-family: 'Courier New', Courier, monospace;">
              ${token}
            </div>
            <p style="font-size: 12px; color: #64748b; margin-top: 8px;">(Mã có hiệu lực trong vòng 10 phút)</p>
          </div>
        </div>

        <div class="footer">
          <p style="margin: 0 0 6px;">© 2026 BambooTravel Platform. Bảo lưu mọi quyền.</p>
          <p style="margin: 0;">Email tự động, vui lòng không phản hồi trực tiếp email này.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `
Xin chào ${displayName},

Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản BambooTravel liên kết với email ${toEmail}.

MÃ XÁC THỰC OTP (6 CHỮ SỐ) CỦA BẠN LÀ:
>>> ${token} <<<

Vui lòng nhập mã OTP trên vào giao diện ứng dụng để thiết lập mật khẩu mới (hiệu lực 10 phút).

Trân trọng,
Đội ngũ bảo mật BambooTravel Platform
  `.trim();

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

