import nodemailer from 'nodemailer';
import { google } from 'googleapis';
import dotenv from 'dotenv';

// Đọc cấu hình từ file .env
dotenv.config();

const OAuth2 = google.auth.OAuth2;

let oauth2ClientInstance = null;

/**
 * Khởi tạo OAuth2 Client của Google API
 */
export function getOAuth2Client() {
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;
  const redirectUri = process.env.REDIRECT_URI || 'https://developers.google.com/oauthplayground';
  const refreshToken = process.env.REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  if (!oauth2ClientInstance) {
    oauth2ClientInstance = new OAuth2(clientId, clientSecret, redirectUri);
    oauth2ClientInstance.setCredentials({ refresh_token: refreshToken });
  }

  return oauth2ClientInstance;
}

/**
 * Tạo Nodemailer Transporter với Google OAuth2
 */
export async function createTransporter() {
  const oauthClient = getOAuth2Client();
  const emailUser = process.env.EMAIL_USER;

  if (!oauthClient || !emailUser) {
    console.warn('⚠️ [Mailer] Chưa cấu hình đầy đủ EMAIL_USER, CLIENT_ID, CLIENT_SECRET hoặc REFRESH_TOKEN.');
    return null;
  }

  try {
    const tokenResponse = await oauthClient.getAccessToken();
    const accessToken = tokenResponse?.token || tokenResponse;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: emailUser,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
        accessToken: accessToken
      }
    });

    return transporter;
  } catch (err) {
    console.error('❌ [Mailer] Lỗi khi lấy AccessToken từ Google OAuth2:', err.message);
    return null;
  }
}

/**
 * Gửi email đặt lại mật khẩu với giao diện HTML thương hiệu VietVoyage
 */
export async function sendPasswordResetEmail({ toEmail, fullName, resetLink, token }) {
  const displayName = fullName || toEmail.split('@')[0];
  const emailUser = process.env.EMAIL_USER;

  console.log(`📧 [Mailer] Bắt đầu chuẩn bị gửi email đặt lại mật khẩu tới "${toEmail}"...`);

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Đặt lại mật khẩu VietVoyage</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fb; margin: 0; padding: 0; color: #1e293b; }
        .wrapper { max-width: 600px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
        .header { background: linear-gradient(135deg, #005baa 0%, #003c73 100%); padding: 36px 30px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
        .header p { margin: 8px 0 0; font-size: 14px; color: #bae6fd; }
        .badge { display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.15); border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #fef08a; margin-bottom: 10px; }
        .content { padding: 32px 30px; line-height: 1.6; font-size: 14px; }
        .greeting { font-size: 16px; font-weight: 700; color: #0f172a; margin-bottom: 12px; }
        .btn-wrapper { text-align: center; margin: 30px 0; }
        .btn-reset { display: inline-block; background: #005baa; color: #ffffff !important; padding: 14px 32px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 10px; box-shadow: 0 4px 12px rgba(0, 91, 170, 0.3); transition: all 0.2s ease; }
        .notice-box { background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 8px; margin: 24px 0; font-size: 13px; color: #92400e; }
        .code-box { background-color: #f1f5f9; padding: 12px; border-radius: 8px; font-family: monospace; font-size: 12px; word-break: break-all; color: #334155; margin-top: 10px; }
        .footer { background-color: #f8fafc; padding: 24px 30px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
        .footer a { color: #005baa; text-decoration: none; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <div class="badge">Bảo mật tài khoản</div>
          <h1>VietVoyage Travel</h1>
          <p>Hệ thống Đặt Tour Du Lịch & Khách Sạn Trực Tuyến</p>
        </div>
        
        <div class="content">
          <p class="greeting">Xin chào ${displayName},</p>
          <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản VietVoyage liên kết với email <strong>${toEmail}</strong>.</p>
          
          <p style="margin-bottom: 8px;">Mã xác thực <strong>OTP</strong> của bạn để nhập vào giao diện là:</p>
          
          <div style="text-align: center; margin: 24px 0;">
            <div style="display: inline-block; background: #eff6ff; border: 2px dashed #005baa; border-radius: 12px; padding: 14px 28px; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #005baa; font-family: 'Courier New', Courier, monospace;">
              ${token}
            </div>
            <p style="font-size: 12px; color: #64748b; margin-top: 8px;">(Mã có hiệu lực trong vòng 10 phút)</p>
          </div>

          <p style="text-align: center; font-size: 12px; color: #94a3b8; margin: 16px 0 8px;">— HOẶC BẤM NÚT DƯỚI ĐỂ VÀO THẲNG FORM ĐỔI MẬT KHẨU —</p>

          <div class="btn-wrapper" style="margin: 16px 0 24px;">
            <a href="${resetLink}" target="_blank" class="btn-reset">Đặt Lại Mật Khẩu Nhanh</a>
          </div>

          <div class="notice-box">
            ⏱️ <strong>Lưu ý quan trọng:</strong>
            <ul style="margin: 6px 0 0; padding-left: 18px;">
              <li>Mã OTP và liên kết này chỉ có hiệu lực trong vòng <strong>10 phút</strong>.</li>
              <li>Chỉ có thể sử dụng <strong>1 lần duy nhất</strong>.</li>
              <li>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email và mật khẩu của bạn vẫn an toàn tuyệt đối.</li>
            </ul>
          </div>

          <p style="font-size: 13px; color: #64748b; margin-top: 24px;">Nếu nút bấm trên không hoạt động, bạn có thể sao chép và dán liên kết sau vào trình duyệt web:</p>
          <div class="code-box">${resetLink}</div>
        </div>

        <div class="footer">
          <p style="margin: 0 0 6px;">© 2026 VietVoyage Platform. Bảo lưu mọi quyền.</p>
          <p style="margin: 0;">Email tự động, vui lòng không phản hồi trực tiếp email này.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `
Xin chào ${displayName},

Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản VietVoyage liên kết với email ${toEmail}.

MÃ XÁC THỰC OTP (6 CHỮ SỐ) CỦA BẠN LÀ:
>>> ${token} <<<

Vui lòng nhập mã OTP trên vào giao diện ứng dụng để thiết lập mật khẩu mới (hiệu lực 10 phút).
Hoặc bạn có thể truy cập nhanh qua đường dẫn:
${resetLink}

Lưu ý:
- Mã OTP và liên kết chỉ có hiệu lực trong 10 phút và sử dụng 1 lần duy nhất.
- Nếu bạn không yêu cầu, vui lòng bỏ qua email này.

Trân trọng,
Đội ngũ bảo mật VietVoyage Platform
  `.trim();

  try {
    const transporter = await createTransporter();
    if (!transporter) {
      console.warn(`⚠️ [Mailer] Không thể tạo Transporter. Tiếp tục mô phỏng hiển thị link:`);
      console.log(`📧 [Mô phỏng] ${resetLink}`);
      return { success: false, simulated: true, resetLink };
    }

    const info = await transporter.sendMail({
      from: `"VietVoyage Security" <${emailUser}>`,
      to: toEmail,
      subject: '🔒 [VietVoyage] Yêu cầu đặt lại mật khẩu tài khoản (Hiệu lực 10 phút)',
      text: textContent,
      html: htmlContent
    });

    console.log(`✅ [Mailer] ĐÃ GỬI EMAIL THÀNH CÔNG tới "${toEmail}"! (MessageID: ${info.messageId})`);
    return { success: true, messageId: info.messageId, resetLink };
  } catch (err) {
    console.error(`❌ [Mailer] Gửi email qua Gmail OAuth2 thất bại:`, err.message);
    console.log(`📧 [Mô phỏng Fallback] ${resetLink}`);
    return { success: false, error: err.message, resetLink };
  }
}

