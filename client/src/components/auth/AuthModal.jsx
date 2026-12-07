import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  MailOpen,
  RotateCw,
  Send,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import { BrandLogo } from "../layout";
import PasswordStrengthBar, {
  calcPasswordStrength,
  getPasswordValidationError,
} from "./PasswordStrengthBar";
import { triggerGoogleLogin } from "./googleAuth";
import { PROVINCES, getDistricts } from "../../data/vietnamLocations";

export default function AuthModal({
  isOpen,
  onClose,
  initialTab = "login",
  onLoginSuccess,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(initialTab); // 'login' | 'register' | 'forgot'

  const clearForgotPasswordState = (keepSuccessNotice = false) => {
    setForgotStep("email");
    setOtpInput("");
    setOtpTimer(600);
    setResendCooldown(0);
    setResetToken("");
    setResetNewPassword("");
    setResetConfirmPassword("");
    setShowResetPassword(false);
    setShowResetConfirmPassword(false);
    if (!keepSuccessNotice) {
      setResetSuccessNotice("");
    }
  };

  useEffect(() => {
    if (location.pathname === "/register") {
      setActiveTab("register");
      clearForgotPasswordState(false);
    } else if (location.pathname === "/forgot-password") {
      setActiveTab("forgot");
      setResetSuccessNotice("");
      if (forgotStep !== "success") {
        setForgotStep("email");
      }
      setOtpInput("");
    } else if (location.pathname === "/login") {
      setActiveTab("login");
      clearForgotPasswordState(true);
    } else if (initialTab) {
      setActiveTab(initialTab);
      clearForgotPasswordState(false);
    }
    setErrorMessage("");
    setSuccessMessage("");
  }, [location.pathname, initialTab, isOpen]);


  // Hỗ trợ phím Escape để đóng nhanh Modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regFullName, setRegFullName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regProvince, setRegProvince] = useState("");
  const [regDistrict, setRegDistrict] = useState("");
  const regRole = "CONSUMER";
  const [agreeTerms, setAgreeTerms] = useState(true);

  const handleProvinceChange = (e) => {
    const prov = e.target.value;
    setRegProvince(prov);
    setRegDistrict("");
  };

  const availableDistricts = getDistricts(regProvince);

  // Đánh giá độ mạnh mật khẩu đăng ký qua thanh điểm 0-4
  const regStrength = calcPasswordStrength(regPassword);

  // Forgot Password & OTP state
  const [forgotStep, setForgotStep] = useState("email"); // 'email' | 'otp' | 'new_password' | 'success'
  const [forgotEmail, setForgotEmail] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpTimer, setOtpTimer] = useState(600); // 10 phút (600s)
  const [resendCooldown, setResendCooldown] = useState(0); // Chống spam gửi lại OTP (30s)
  const [resetSuccessNotice, setResetSuccessNotice] = useState("");
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  // Đếm ngược thời gian hết hạn OTP (10 phút)
  useEffect(() => {
    let interval = null;
    if (activeTab === "forgot" && forgotStep === "otp" && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTab, forgotStep, otpTimer]);

  // Đếm ngược cooldown gửi lại OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Đếm ngược tự động chuyển về trang Đăng nhập sau khi đổi mật khẩu thành công
  useEffect(() => {
    let timer = null;
    if (activeTab === "forgot" && forgotStep === "success") {
      if (redirectCountdown > 0) {
        timer = setTimeout(() => {
          setRedirectCountdown((prev) => prev - 1);
        }, 1000);
      } else {
        handleGoToLoginAfterReset();
      }
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [activeTab, forgotStep, redirectCountdown]);

  const formatOtpTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Reset Password state
  const [resetToken, setResetToken] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] =
    useState(false);

  // Đánh giá độ mạnh mật khẩu đặt lại mới qua thanh điểm 0-4:
  const resetStrength = calcPasswordStrength(resetNewPassword);

  // Loading & error
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Đặt lại toàn bộ dữ liệu nhập trên các form về trạng thái trống sạch
  const resetAllAuthFields = () => {
    setLoginIdentifier("");
    setLoginPassword("");
    setShowLoginPassword(false);
    setRegFullName("");
    setRegPhone("");
    setRegEmail("");
    setRegPassword("");
    setRegConfirmPassword("");
    setShowRegPassword(false);
    setShowRegConfirmPassword(false);
    setRegProvince("");
    setRegDistrict("");
    setAgreeTerms(true);
    setForgotEmail("");
    setErrorMessage("");
    setSuccessMessage("");
    clearForgotPasswordState(false);
  };

  useEffect(() => {
    if (!isOpen) {
      resetAllAuthFields();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Xử lý Đăng nhập nhanh bằng Google
  const handleGoogleLogin = () => {
    setErrorMessage("");
    setSuccessMessage("");
    triggerGoogleLogin({
      onStart: () => setIsLoading(true),
      onSuccess: (data) => {
        setIsLoading(false);
        resetAllAuthFields();
        setSuccessMessage("Đăng nhập Google thành công! Đang chuyển hướng...");
        if (onLoginSuccess) {
          onLoginSuccess(data.user, data.token);
        }
      },
      onError: (err) => {
        setIsLoading(false);
        setErrorMessage(
          typeof err === "string" ? err : "Đăng nhập Google thất bại.",
        );
      },
    });
  };

  // Xử lý Đăng Nhập qua Identity Service
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(
          data.message ||
            "Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.",
        );
      }

      resetAllAuthFields();
      setSuccessMessage("Đăng nhập thành công! Đang chuyển hướng...");
      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.token);
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Xử lý Đăng Ký qua Identity Service
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const regPassErr = getPasswordValidationError(regStrength, "Mật khẩu");
    if (regPassErr) {
      setErrorMessage(regPassErr);
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp");
      return;
    }

    if (!agreeTerms) {
      setErrorMessage(
        "Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật",
      );
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regFullName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
          role: "CONSUMER",
          province: regProvince,
          district: regDistrict,
          address: regDistrict ? `${regDistrict}, ${regProvince}` : regProvince,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Đăng ký tài khoản thất bại.");
      }

      resetAllAuthFields();
      setSuccessMessage("Đăng ký tài khoản thành công! Tự động đăng nhập...");
      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.token);
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // 1. Xử lý Yêu cầu gửi mã OTP đặt lại mật khẩu
  const handleForgotPasswordSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(
          data.message || "Không thể gửi mã OTP. Vui lòng thử lại sau.",
        );
      }

      // Nếu đang ở bước OTP và bấm gửi lại:
      if (forgotStep === "otp") {
        setSuccessMessage("Đã gửi lại mã OTP mới đến hộp thư của bạn.");
      }

      // Chuyển sang bước nhập mã OTP
      setForgotStep("otp");
      setOtpTimer(600);
      setResendCooldown(30);
      setOtpInput("");
    } catch (err) {
      setErrorMessage(
        err.message || "Có lỗi xảy ra khi yêu cầu đặt lại mật khẩu.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Xử lý Xác thực mã OTP 6 chữ số
  const handleVerifyOtpSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (otpTimer <= 0) {
      setErrorMessage(
        'Mã OTP đã hết hạn. Vui lòng bấm "Gửi lại mã OTP" để nhận mã mới.',
      );
      return;
    }

    const cleanOtp = (otpInput || "").trim().replace(/\s+/g, "");
    if (!cleanOtp) {
      setErrorMessage("Vui lòng nhập mã OTP gồm 6 chữ số.");
      return;
    }
    if (cleanOtp.length < 6) {
      setErrorMessage("Mã OTP không hợp lệ (gồm 6 chữ số).");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/auth/verify-reset-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          otp: cleanOtp,
          email: forgotEmail.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.valid) {
        throw new Error(
          data.message || "Mã OTP không chính xác hoặc đã hết hạn.",
        );
      }

      setResetToken(cleanOtp);
      setForgotStep("new_password");
      setSuccessMessage("");
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Xử lý Xác nhận Đặt lại mật khẩu mới
  const handleResetPasswordSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const activeCode = resetToken.trim() || otpInput.trim().replace(/\s+/g, "");
    if (!activeCode) {
      setErrorMessage("Mã OTP xác nhận không được để trống.");
      return;
    }

    const resetPassErr = getPasswordValidationError(
      resetStrength,
      "Mật khẩu mới",
    );
    if (resetPassErr) {
      setErrorMessage(resetPassErr);
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail.trim(),
          token: activeCode,
          newPassword: resetNewPassword,
          confirmPassword: resetConfirmPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Đặt lại mật khẩu thất bại.");
      }

      // Kích hoạt bước thông báo hoàn tất thành công (Step 4)
      setForgotStep("success");
      setRedirectCountdown(3);
      setSuccessMessage("");
      setErrorMessage("");
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Điều hướng chuyển về màn hình đăng nhập sau khi hoàn tất đổi mật khẩu
  const handleGoToLoginAfterReset = () => {
    const targetEmail = forgotEmail || loginIdentifier;
    setLoginIdentifier(targetEmail);
    setLoginPassword("");
    setResetSuccessNotice(
      "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.",
    );
    navigate("/login", { replace: true, state: location.state });
    setActiveTab("login");
    clearForgotPasswordState(true);
    setErrorMessage("");
    setSuccessMessage("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-[460px] bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/90 my-auto relative animate-in zoom-in-95 duration-200"
      >
        {/* Nút đóng modal góc phải */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Đóng"
        >
          <X aria-hidden="true" className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-7">
          {/* Header Form */}
          <div className="mb-5 pr-9">
            <h2
              id="auth-modal-title"
              className="font-display text-2xl sm:text-[1.75rem] leading-tight text-slate-900"
            >
              {activeTab === "login" && "Đăng nhập tài khoản"}
              {activeTab === "register" && "Đăng ký tài khoản"}
              {activeTab === "forgot" &&
                (forgotStep === "email"
                  ? "Khôi phục mật khẩu"
                  : forgotStep === "otp"
                    ? "Xác thực mã OTP"
                    : forgotStep === "success"
                      ? "Đặt lại mật khẩu thành công"
                      : "Đặt mật khẩu mới")}
            </h2>
            {activeTab === "login" && (
              <p className="text-xs text-slate-500 mt-1.5">
                Đăng nhập để đặt tour và theo dõi hành trình BambooTravel.
              </p>
            )}
            {activeTab === "forgot" && forgotStep !== "success" && (
              <p className="text-xs text-slate-500 mt-1.5">
                {forgotStep === "email"
                  ? "Nhập email để nhận mã OTP 6 chữ số."
                  : forgotStep === "otp"
                    ? "Kiểm tra hộp thư và nhập mã gồm 6 chữ số."
                    : "Tạo mật khẩu mới cho tài khoản của bạn."}
              </p>
            )}
          </div>
          {/* Thông báo Alert */}
          {errorMessage && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-4 p-3 bg-terracotta-50 border border-terracotta-200 text-terracotta-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in"
            >
              <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div
              aria-live="polite"
              className="mb-4 p-3 bg-bamboo-50 border border-bamboo-200 text-bamboo-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in"
            >
              <CheckCircle2 aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* ================= 1. FORM ĐĂNG NHẬP ================= */}
          {activeTab === "login" && (
            <form
              onSubmit={handleLoginSubmit}
              autoComplete="off"
              className="space-y-4"
            >
              {/* Banner thông báo Đặt lại mật khẩu thành công */}
              {resetSuccessNotice && (
                <div
                  aria-live="polite"
                  className="p-3 rounded-xl bg-bamboo-50 border border-bamboo-200 text-bamboo-900 text-xs flex items-center justify-between gap-2 animate-in fade-in"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      aria-hidden="true"
                      className="w-4 h-4 text-bamboo-700 shrink-0"
                    />
                    <span className="font-medium">{resetSuccessNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetSuccessNotice("")}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer p-0.5 rounded"
                    aria-label="Đóng thông báo"
                  >
                    <X aria-hidden="true" className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Số điện thoại hoặc Email */}
              <div>
                <label
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                  htmlFor="modal-login-identifier"
                >
                  Số điện thoại hoặc Email
                </label>
                <input
                  id="modal-login-identifier"
                  type="text"
                  autoComplete="off"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  required
                  placeholder="Nhập số điện thoại hoặc email"
                  className="block w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                />
              </div>

              {/* Mật khẩu & Quên mật khẩu */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="modal-login-password"
                  >
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/forgot-password", {
                        replace: true,
                        state: location.state,
                      });
                      setActiveTab("forgot");
                      setErrorMessage("");
                      setSuccessMessage("");
                      setForgotEmail(
                        loginIdentifier && loginIdentifier.includes("@")
                          ? loginIdentifier
                          : "",
                      );
                    }}
                    className="text-xs text-bamboo-700 hover:text-bamboo-900 hover:underline font-semibold cursor-pointer rounded"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="modal-login-password"
                    type={showLoginPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu"
                    className="block w-full h-11 rounded-xl border border-slate-200 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-1 my-1 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label={showLoginPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    title={showLoginPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showLoginPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Nút Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-sm transition-colors duration-200 shadow-md flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập ngay</span>
                    <ArrowRight aria-hidden="true" className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Social Divider */}
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <span className="relative bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Hoặc tiếp tục với
                </span>
              </div>

              {/* Social Buttons */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="h-10 flex items-center justify-center gap-2 px-3 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 cursor-pointer active:scale-95 disabled:opacity-60"
                  title="Đăng nhập nhanh với tài khoản Google"
                >
                  <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                      fill="#4285F4"
                    ></path>
                    <path
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                      fill="#34A853"
                    ></path>
                    <path
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.94 0 12s.45 3.84 1.25 5.42l4.03-3.15z"
                      fill="#FBBC05"
                    ></path>
                    <path
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                      fill="#EA4335"
                    ></path>
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  className="h-10 flex items-center justify-center gap-2 px-3 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 cursor-pointer active:scale-95"
                  title="Đăng nhập qua Facebook (sắp ra mắt)"
                  onClick={() =>
                    setErrorMessage(
                      "Phương thức đăng nhập qua Facebook sẽ sớm được hỗ trợ. Vui lòng đăng nhập bằng Google hoặc Email/SĐT.",
                    )
                  }
                >
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#1877F2] text-white shrink-0">
                    <BrandLogo brand="facebook" className="w-2.5 h-2.5" />
                  </span>
                  <span>Facebook</span>
                </button>

                <button
                  type="button"
                  className="h-10 flex items-center justify-center gap-2 px-3 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 hover:border-slate-300 transition-all text-xs font-semibold text-slate-700 cursor-pointer active:scale-95"
                  title="Đăng nhập qua Apple ID (sắp ra mắt)"
                  onClick={() =>
                    setErrorMessage(
                      "Phương thức đăng nhập qua Apple ID sẽ sớm được hỗ trợ. Vui lòng đăng nhập bằng Google hoặc Email/SĐT.",
                    )
                  }
                >
                  <BrandLogo
                    brand="apple"
                    className="w-3.5 h-3.5 text-slate-900"
                  />
                  <span>Apple</span>
                </button>
              </div>

              {/* Chuyển qua tab Đăng ký */}
              <div className="text-center pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-600">
                  Chưa có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/register", {
                        replace: true,
                        state: location.state,
                      });
                      setActiveTab("register");
                      setErrorMessage("");
                    }}
                    className="font-bold text-bamboo-700 hover:text-bamboo-900 hover:underline transition-colors ml-1 cursor-pointer rounded"
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* ================= 2. FORM ĐĂNG KÝ ================= */}
          {activeTab === "register" && (
            <form
              onSubmit={handleRegisterSubmit}
              autoComplete="off"
              className="space-y-2.5 sm:space-y-3"
            >
              {/* Hàng 1: Họ và tên & Số điện thoại */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-name"
                  >
                    Họ và tên
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <input
                      id="modal-reg-name"
                      type="text"
                      autoComplete="off"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      required
                      placeholder="Nguyễn Văn A"
                      className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50"
                    />
                  </div>
                </div>

                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-phone"
                  >
                    Số điện thoại
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <input
                      id="modal-reg-phone"
                      type="tel"
                      autoComplete="off"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      required
                      placeholder="Số điện thoại"
                      className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50"
                    />
                  </div>
                </div>
              </div>

              {/* Hàng 2: Email */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1"
                  htmlFor="modal-reg-email"
                >
                  Địa chỉ Email
                </label>
                <div className="relative rounded-xl shadow-xs">
                  <input
                    id="modal-reg-email"
                    type="email"
                    autoComplete="off"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    placeholder="Nhập địa chỉ email"
                    className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Hàng 3: Tỉnh / Thành & Quận / Huyện */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-province"
                  >
                    Tỉnh / Thành
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <select
                      id="modal-reg-province"
                      value={regProvince}
                      onChange={handleProvinceChange}
                      className={`block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm ${
                        regProvince
                          ? "text-brand-primary font-semibold"
                          : "text-slate-500 font-normal"
                      } focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50 cursor-pointer`}
                    >
                      <option value="" className="text-slate-400">
                        Chọn Tỉnh / Thành
                      </option>
                      {PROVINCES.map((prov) => (
                        <option
                          key={prov}
                          value={prov}
                          className="text-slate-800 font-normal"
                        >
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-district"
                  >
                    Quận / Huyện
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <select
                      id="modal-reg-district"
                      value={regDistrict}
                      onChange={(e) => setRegDistrict(e.target.value)}
                      className={`block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm ${
                        regDistrict
                          ? "text-slate-800 font-medium"
                          : "text-slate-500"
                      } focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50 cursor-pointer`}
                    >
                      <option value="" className="text-slate-400">
                        Chọn Quận / Huyện
                      </option>
                      {availableDistricts.map((dist) => (
                        <option
                          key={dist}
                          value={dist}
                          className="text-slate-800 font-normal"
                        >
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Hàng 3: Mật khẩu & Xác nhận mật khẩu */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-password"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <input
                      id="modal-reg-password"
                      type={showRegPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      placeholder="Nhập mật khẩu"
                      className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      title={showRegPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-password-confirm"
                  >
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <input
                      id="modal-reg-password-confirm"
                      type={showRegConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                      placeholder="Nhập lại mật khẩu"
                      className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowRegConfirmPassword(!showRegConfirmPassword)
                      }
                      className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      title={
                        showRegConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                    >
                      {showRegConfirmPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Thanh dự báo độ mạnh mật khẩu (Score 0-4) */}
              <PasswordStrengthBar
                password={regPassword}
                strength={regStrength}
              />

              {/* Hàng 4: Điều khoản */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="flex items-start gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                  />
                  <span className="text-[11px] text-slate-600 leading-snug">
                    Tôi đồng ý với{" "}
                    <a
                      href="#"
                      className="text-brand-primary font-semibold hover:underline"
                    >
                      Điều khoản
                    </a>{" "}
                    &{" "}
                    <a
                      href="#"
                      className="text-brand-primary font-semibold hover:underline"
                    >
                      Chính sách bảo mật
                    </a>
                  </span>
                </label>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang tạo tài khoản...</span>
                  </>
                ) : (
                  <span>Tạo tài khoản</span>
                )}
              </button>

              {/* Thông báo nếu đã có tài khoản thì đăng nhập */}
              <div className="text-center pt-2 border-t border-slate-100 mt-2">
                <p className="text-xs text-slate-600">
                  Đã có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      navigate("/login", {
                        replace: true,
                        state: location.state,
                      });
                      setActiveTab("login");
                      setErrorMessage("");
                    }}
                    className="font-bold text-brand-primary hover:text-brand-primaryDark hover:underline transition-colors ml-1 cursor-pointer"
                  >
                    Đăng nhập ngay
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* ================= 3. QUY TRÌNH KHÔI PHỤC MẬT KHẨU QUA MÃ OTP ================= */}
          {activeTab === "forgot" && (
            <div className="space-y-4">
              {/* Thanh tiến trình tối giản 3 bước */}
              {forgotStep !== "success" && (
                <div
                  className="grid grid-cols-3 gap-2"
                  aria-label="Tiến trình khôi phục mật khẩu"
                >
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      forgotStep === "email"
                        ? "bg-bamboo-700"
                        : "bg-bamboo-500"
                    }`}
                  />
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      forgotStep === "otp"
                        ? "bg-bamboo-700"
                        : forgotStep === "new_password"
                          ? "bg-bamboo-500"
                          : "bg-slate-200"
                    }`}
                  />
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      forgotStep === "new_password"
                        ? "bg-bamboo-700"
                        : "bg-slate-200"
                    }`}
                  />
                </div>
              )}

              {/* --- BƯỚC 1: NHẬP EMAIL --- */}
              {forgotStep === "email" && (
                <form
                  onSubmit={handleForgotPasswordSubmit}
                  autoComplete="off"
                  className="space-y-4"
                >
                  <div>
                    <label
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                      htmlFor="modal-forgot-email"
                    >
                      Email tài khoản
                    </label>
                    <input
                      id="modal-forgot-email"
                      type="email"
                      autoComplete="off"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                      placeholder="name@example.com"
                      className="block w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-sm transition-colors duration-200 shadow-md flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                        <span>Đang gửi mã...</span>
                      </>
                    ) : (
                      <>
                        <Send aria-hidden="true" className="w-4 h-4" />
                        <span>Gửi mã OTP</span>
                      </>
                    )}
                  </button>

                  <div className="text-center pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        clearForgotPasswordState(false);
                        navigate("/login", {
                          replace: true,
                          state: location.state,
                        });
                        setActiveTab("login");
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-bamboo-700 transition-colors cursor-pointer rounded"
                    >
                      <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>Quay lại đăng nhập</span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 2: NHẬP MÃ OTP GỌN NHẸ --- */}
              {forgotStep === "otp" && (
                <form
                  onSubmit={handleVerifyOtpSubmit}
                  autoComplete="off"
                  className="space-y-4 animate-in fade-in"
                >
                  <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-bamboo-50/80 border border-bamboo-200/70 text-xs text-slate-700">
                    <MailOpen
                      aria-hidden="true"
                      className="w-4 h-4 text-bamboo-700 shrink-0"
                    />
                    <span className="truncate">
                      Đã gửi mã 6 số tới{" "}
                      <strong className="text-slate-900">{forgotEmail}</strong>
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        className="block text-xs font-semibold text-slate-700"
                        htmlFor="modal-otp-input"
                      >
                        Mã OTP
                      </label>
                      <span
                        className={`font-mono tabular-nums text-xs font-bold inline-flex items-center gap-1 ${
                          otpTimer > 60
                            ? "text-bamboo-700"
                            : "text-terracotta-600 animate-pulse"
                        }`}
                      >
                        <Timer aria-hidden="true" className="w-3.5 h-3.5" />
                        {otpTimer > 0 ? formatOtpTimer(otpTimer) : "Hết hạn"}
                      </span>
                    </div>
                    <input
                      id="modal-otp-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={6}
                      autoFocus
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(
                          e.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      required
                      placeholder="••••••"
                      className="block w-full text-center tracking-[0.45em] font-mono tabular-nums text-2xl font-extrabold py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-300 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                    />
                    {otpTimer === 0 && (
                      <p className="mt-1.5 text-xs font-medium text-terracotta-600">
                        Mã đã hết hạn. Vui lòng gửi lại.
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isLoading || otpTimer === 0 || otpInput.trim().length < 6
                    }
                    className="w-full h-11 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-sm transition-colors duration-200 shadow-md flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                        <span>Đang kiểm tra...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck aria-hidden="true" className="w-4 h-4" />
                        <span>Xác nhận mã OTP</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep("email");
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="font-semibold text-slate-600 hover:text-bamboo-700 transition-colors cursor-pointer flex items-center gap-1 rounded"
                    >
                      <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>Đổi email</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleForgotPasswordSubmit}
                      disabled={isLoading || resendCooldown > 0}
                      className="font-semibold text-bamboo-700 hover:text-bamboo-900 hover:underline transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed rounded"
                    >
                      <RotateCw aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>
                        {resendCooldown > 0
                          ? `Gửi lại (${resendCooldown}s)`
                          : "Gửi lại mã"}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 3: FORM THIẾT LẬP MẬT KHẨU MỚI --- */}
              {forgotStep === "new_password" && (
                <form
                  onSubmit={handleResetPasswordSubmit}
                  autoComplete="off"
                  className="space-y-3.5 animate-in fade-in"
                >
                  <p className="text-xs text-slate-500 truncate">
                    Tài khoản:{" "}
                    <strong className="text-slate-900">{forgotEmail}</strong>
                  </p>

                  {/* Mật khẩu mới & Xác nhận mật khẩu mới */}
                  <div className="space-y-3">
                    <div>
                      <label
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                        htmlFor="modal-reset-new-password"
                      >
                        Mật khẩu mới
                      </label>
                      <div className="relative">
                        <input
                          id="modal-reset-new-password"
                          type={showResetPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          required
                          autoFocus
                          placeholder="Nhập mật khẩu mới"
                          className="block w-full h-11 rounded-xl border border-slate-200 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowResetPassword(!showResetPassword)
                          }
                          className="absolute inset-y-0 right-1 my-1 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label={
                            showResetPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                          }
                          title={
                            showResetPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                          }
                        >
                          {showResetPassword ? (
                            <EyeOff aria-hidden="true" className="w-4 h-4" />
                          ) : (
                            <Eye aria-hidden="true" className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                        htmlFor="modal-reset-confirm-password"
                      >
                        Xác nhận mật khẩu mới
                      </label>
                      <div className="relative">
                        <input
                          id="modal-reset-confirm-password"
                          type={showResetConfirmPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={resetConfirmPassword}
                          onChange={(e) =>
                            setResetConfirmPassword(e.target.value)
                          }
                          required
                          placeholder="Nhập lại mật khẩu mới"
                          className="block w-full h-11 rounded-xl border border-slate-200 pl-3.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/70 focus:outline-none focus:bg-white focus:border-bamboo-700 focus:ring-4 focus:ring-bamboo-700/15 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowResetConfirmPassword(
                              !showResetConfirmPassword,
                            )
                          }
                          className="absolute inset-y-0 right-1 my-1 w-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          aria-label={
                            showResetConfirmPassword
                              ? "Ẩn mật khẩu"
                              : "Hiện mật khẩu"
                          }
                          title={
                            showResetConfirmPassword
                              ? "Ẩn mật khẩu"
                              : "Hiện mật khẩu"
                          }
                        >
                          {showResetConfirmPassword ? (
                            <EyeOff aria-hidden="true" className="w-4 h-4" />
                          ) : (
                            <Eye aria-hidden="true" className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Thanh dự báo độ mạnh mật khẩu (Score 0-4) */}
                  <PasswordStrengthBar
                    password={resetNewPassword}
                    strength={resetStrength}
                  />

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-sm transition-colors duration-200 shadow-md flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                        <span>Đang cập nhật...</span>
                      </>
                    ) : (
                      <>
                        <Check aria-hidden="true" className="w-4 h-4" />
                        <span>Xác nhận đổi mật khẩu</span>
                      </>
                    )}
                  </button>

                  <div className="text-center pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        clearForgotPasswordState(false);
                        navigate("/login", {
                          replace: true,
                          state: location.state,
                        });
                        setActiveTab("login");
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-bamboo-700 transition-colors cursor-pointer rounded"
                    >
                      <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>Quay lại đăng nhập</span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 4: THÔNG BÁO ĐẶT LẠI MẬT KHẨU THÀNH CÔNG --- */}
              {forgotStep === "success" && (
                <div className="py-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
                  <div className="w-14 h-14 mx-auto rounded-full bg-bamboo-100 text-bamboo-700 flex items-center justify-center">
                    <Check aria-hidden="true" className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display text-xl text-slate-900">
                      Đặt lại mật khẩu thành công!
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                      Mật khẩu của bạn đã được cập nhật thành công. Vui lòng
                      đăng nhập bằng mật khẩu mới.
                    </p>
                  </div>

                  <div className="pt-2 max-w-sm mx-auto space-y-2.5">
                    <button
                      type="button"
                      onClick={handleGoToLoginAfterReset}
                      className="w-full h-11 px-6 rounded-full bg-bamboo-700 hover:bg-bamboo-900 text-cream font-semibold text-sm transition-colors duration-200 shadow-md flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
                    >
                      <LogIn aria-hidden="true" className="w-4 h-4" />
                      <span>Đăng nhập ngay</span>
                    </button>

                    <p className="text-[11.5px] text-slate-400 flex items-center justify-center gap-1.5">
                      <History aria-hidden="true" className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Tự động chuyển về màn hình đăng nhập sau{" "}
                        <strong className="text-bamboo-700 font-bold">
                          {redirectCountdown}s
                        </strong>
                        ...
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bảo mật & Chứng chỉ an toàn */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-slate-500 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Lock aria-hidden="true" className="w-3.5 h-3.5 text-bamboo-700" />
              <span>Bảo mật thông tin tài khoản</span>
            </div>
            <div className="flex items-center gap-1.5 font-semibold text-bamboo-700">
              <ShieldCheck aria-hidden="true" className="w-3.5 h-3.5" />
              <span>An toàn 100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
