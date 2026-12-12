import nodemailer from 'nodemailer';
import { google } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config();

const OAuth2 = google.auth.OAuth2;

let oauth2ClientInstance = null;

/**
 * Khởi tạo OAuth2 Client của Google API dùng chung cho các dịch vụ gửi email.
 */
export function getOAuth2Client() {
  const clientId = process.env.CLIENT_ID;
  const clientSecret = process.env.CLIENT_SECRET;
  const redirectUri =
    process.env.REDIRECT_URI || 'https://developers.google.com/oauthplayground';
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
 * Tạo Nodemailer Transporter sử dụng Gmail OAuth2.
 */
export async function createTransporter() {
  const oauthClient = getOAuth2Client();
  const emailUser = process.env.EMAIL_USER;

  if (!oauthClient || !emailUser) {
    console.warn(
      '[Mailer] Chưa cấu hình đầy đủ EMAIL_USER, CLIENT_ID, CLIENT_SECRET hoặc REFRESH_TOKEN.',
    );
    return null;
  }

  try {
    const tokenResponse = await oauthClient.getAccessToken();
    const accessToken = tokenResponse?.token || tokenResponse;

    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: emailUser,
        clientId: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        refreshToken: process.env.REFRESH_TOKEN,
        accessToken,
      },
    });
  } catch (err) {
    console.error(
      '[Mailer] Lỗi khi lấy AccessToken từ Google OAuth2:',
      err.message,
    );
    return null;
  }
}

/**
 * Escape ký tự HTML đặc biệt để tránh vỡ layout hoặc XSS trong nội dung email.
 */
export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Khung HTML tối giản dùng chung cho mọi email thương hiệu BambooTravel (tương thích Gmail/Outlook).
 */
export function renderBambooEmailLayout({
  title = 'BambooTravel',
  badge = '',
  heading = '',
  bodyHtml = '',
  footerNote = '© 2026 BambooTravel · Hotline 1800 646 888',
} = {}) {
  const safeBadge = badge
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#e2ebe3;color:#25412e;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">${escapeHtml(badge)}</span>`
    : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#f6f2ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#221f1b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;background-color:#ffffff;border:1px solid #e7e0d4;border-radius:14px;overflow:hidden;border-collapse:separate;">
          <tr>
            <td style="height:4px;background-color:#25412e;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:24px 28px 16px;border-bottom:1px solid #f3efe7;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                <tr>
                  <td style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#1f3627;">BambooTravel</td>
                  <td align="right">${safeBadge}</td>
                </tr>
              </table>
              ${
                heading
                  ? `<h1 style="margin:14px 0 0;font-size:20px;line-height:1.3;font-weight:700;color:#221f1b;">${escapeHtml(heading)}</h1>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;font-size:14px;line-height:1.6;color:#4a433a;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:14px 28px;background-color:#faf8f4;border-top:1px solid #f3efe7;font-size:12px;color:#7e7566;text-align:center;">
              ${escapeHtml(footerNote)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Nhận diện địa chỉ email test để bỏ qua gửi SMTP thật trong môi trường kiểm thử.
 */
export function isTestEmailAddress(toEmail = '') {
  const normalized = String(toEmail).trim().toLowerCase();
  return (
    process.env.NODE_ENV === 'test' ||
    process.env.SKIP_MAIL === 'true' ||
    normalized.endsWith('@dulich.vn') ||
    normalized.endsWith('@example.com') ||
    normalized.startsWith('forgot_test_') ||
    normalized.startsWith('tester_') ||
    normalized.includes('test')
  );
}
