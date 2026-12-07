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
