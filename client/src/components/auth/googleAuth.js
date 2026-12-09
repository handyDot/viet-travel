/**
 * Tiện ích đăng nhập nhanh bằng Google (Google Identity Services)
 */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

let scriptPromise = null;

/**
 * Tải Google Identity Services SDK động nếu chưa có
 */
export const loadGoogleScript = () => {
  if (window.google?.accounts) {
    return Promise.resolve(window.google);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById("google-gsi-client");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", reject);
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = (err) => {
      scriptPromise = null;
      reject(err);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
};

/**
 * Gửi token xác thực Google về backend API Gateway
 */
async function sendAuthTokenToBackend(payload, onSuccess, onError) {
  try {
    const res = await fetch("/api/v1/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const rawText = await res.text();
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      // Phản hồi không phải JSON (ví dụ HTML 404/502 của proxy)
    }

    if (res.ok && data?.success) {
      onSuccess?.(data);
    } else {
      const errorMsg =
        data?.message ||
        (res.status === 404
          ? "Dịch vụ xác thực Google chưa sẵn sàng (HTTP 404). Vui lòng thử lại sau."
          : `Đăng nhập Google thất bại (HTTP ${res.status}).`);
      onError?.(errorMsg);
    }
  } catch (err) {
    onError?.(err.message || "Lỗi kết nối tới máy chủ.");
  }
}

/**
 * Kích hoạt popup đăng nhập Google mượt mà & bảo mật
 */
export const triggerGoogleLogin = ({ onSuccess, onError, onStart }) => {
  if (!GOOGLE_CLIENT_ID) {
    onError?.("Chưa cấu hình VITE_GOOGLE_CLIENT_ID trong file .env.");
    return;
  }

  onStart?.();

  loadGoogleScript()
    .then((google) => {
      // 1. Dùng OAuth2 Token Client (Hỗ trợ mở popup ngay khi click nút custom)
      if (google?.accounts?.oauth2) {
        const tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: "email profile openid",
          callback: async (response) => {
            if (response.error) {
              if (response.error === "popup_closed_by_user") {
                onError?.("Bạn đã đóng cửa sổ đăng nhập Google.");
              } else {
                onError?.(response.error_description || response.error);
              }
              return;
            }

            if (response.access_token) {
              await sendAuthTokenToBackend(
                { accessToken: response.access_token },
                onSuccess,
                onError
              );
            } else {
              onError?.("Không nhận được access_token từ Google.");
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: "select_account" });
      } else if (google?.accounts?.id) {
        // Fallback dùng Google ID Token (Credential)
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (response.credential) {
              await sendAuthTokenToBackend(
                { idToken: response.credential },
                onSuccess,
                onError
              );
            } else {
              onError?.("Không nhận được idToken từ Google.");
            }
          },
        });
        google.accounts.id.prompt();
      }
    })
    .catch((err) => {
      console.error("Lỗi khởi tạo Google Sign-In:", err);
      onError?.("Không thể kết nối đến máy chủ Google. Vui lòng thử lại sau.");
    });
};

