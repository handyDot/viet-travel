import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import PasswordStrengthBar, {
  calcPasswordStrength,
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

  useEffect(() => {
    if (location.pathname === "/register") {
      setActiveTab("register");
      setResetSuccessNotice("");
    } else if (location.pathname === "/forgot-password") {
      setActiveTab("forgot");
      setResetSuccessNotice("");
    } else if (location.pathname === "/login") {
      setActiveTab("login");
    } else if (initialTab) {
      setActiveTab(initialTab);
    }
    if (forgotStep !== "success") {
      setForgotStep("email");
    }
    setOtpInput("");
    setErrorMessage("");
    setSuccessMessage("");
  }, [location.pathname, initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setResetSuccessNotice("");
      setForgotStep("email");
    }
  }, [isOpen]);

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
  const [rememberMe, setRememberMe] = useState(true);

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
  const [forgotSuccessNotice, setForgotSuccessNotice] = useState("");
  const [devResetToken, setDevResetToken] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpTimer, setOtpTimer] = useState(600); // 10 phút (600s)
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

  if (!isOpen) return null;

  // Xử lý Đăng nhập nhanh bằng Google
  const handleGoogleLogin = () => {
    setErrorMessage("");
    setSuccessMessage("");
    triggerGoogleLogin({
      onStart: () => setIsLoading(true),
      onSuccess: (data) => {
        setIsLoading(false);
        setSuccessMessage(
          "🎉 Đăng nhập Google thành công! Đang chuyển hướng...",
        );
        if (onLoginSuccess) {
          onLoginSuccess(data.user, data.token);
        }
        setTimeout(() => {
          onClose();
        }, 800);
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

      setSuccessMessage("Đăng nhập thành công! Đang chuyển hướng...");
      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.token);
      }
      setTimeout(() => {
        onClose();
      }, 700);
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

    if (!regStrength.allValid) {
      if (!regStrength.length) {
        setErrorMessage("Mật khẩu phải có độ dài tối thiểu 6 ký tự.");
      } else if (!regStrength.hasUpper) {
        setErrorMessage("Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z).");
      } else if (!regStrength.hasLower) {
        setErrorMessage("Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).");
      } else if (!regStrength.hasNumber) {
        setErrorMessage("Mật khẩu phải chứa ít nhất 1 chữ số (0-9).");
      } else if (!regStrength.hasSpecial) {
        setErrorMessage(
          "Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).",
        );
      }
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

      setSuccessMessage("Đăng ký tài khoản thành công! Tự động đăng nhập...");
      if (onLoginSuccess) {
        onLoginSuccess(data.user, data.token);
      }
      setTimeout(() => {
        onClose();
      }, 900);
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
    setForgotSuccessNotice("");
    setDevResetToken("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      const data = await res.json();
      const msg =
        data.message ||
        "Nếu email của bạn tồn tại trong hệ thống, chúng tôi đã gửi một mã OTP đến đó. Vui lòng kiểm tra hộp thư.";
      setForgotSuccessNotice(msg);
      setSuccessMessage(msg);

      if (data.resetToken) {
        setDevResetToken(data.resetToken);
      }

      // Tự động chuyển sang bước nhập mã OTP
      setForgotStep("otp");
      setOtpTimer(600);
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

    const cleanOtp = (otpInput || "").trim().replace(/\s+/g, "");
    if (!cleanOtp) {
      setErrorMessage("Vui lòng nhập mã OTP gồm 6 chữ số.");
      return;
    }
    if (cleanOtp.length < 4) {
      setErrorMessage("Mã OTP không hợp lệ (tối thiểu 6 chữ số).");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/v1/auth/verify-reset-token?token=${encodeURIComponent(cleanOtp)}&email=${encodeURIComponent(forgotEmail.trim())}`,
      );
      const data = await res.json();

      if (!res.ok || !data.valid) {
        throw new Error(
          data.message || "Mã OTP không chính xác hoặc đã hết hạn.",
        );
      }

      setResetToken(cleanOtp);
      setForgotStep("new_password");
      setSuccessMessage(
        "Xác thực OTP thành công! Mời bạn thiết lập mật khẩu mới bên dưới.",
      );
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

    if (!resetStrength.allValid) {
      if (!resetStrength.length) {
        setErrorMessage("Mật khẩu mới phải có độ dài tối thiểu 6 ký tự.");
      } else if (!resetStrength.hasUpper) {
        setErrorMessage(
          "Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z).",
        );
      } else if (!resetStrength.hasLower) {
        setErrorMessage(
          "Mật khẩu mới phải chứa ít nhất 1 chữ cái thường (a-z).",
        );
      } else if (!resetStrength.hasNumber) {
        setErrorMessage("Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9).");
      } else if (!resetStrength.hasSpecial) {
        setErrorMessage(
          "Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).",
        );
      }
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
      `Mật khẩu mới của tài khoản ${targetEmail ? `"${targetEmail}"` : ""} đã được cập nhật thành công. Vui lòng đăng nhập với mật khẩu mới.`,
    );
    navigate("/login", { replace: true, state: location.state });
    setActiveTab("login");
    setForgotStep("email");
    setOtpInput("");
    setForgotSuccessNotice("");
    setDevResetToken("");
    setResetToken("");
    setResetNewPassword("");
    setResetConfirmPassword("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
    >
      <div
        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80 my-auto relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nút đóng modal góc phải */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer"
          aria-label="Đóng"
        >
          <i className="fa-solid fa-xmark text-sm"></i>
        </button>

        <div className="p-5 sm:p-7">
          {/* Header Form */}
          <div className="mb-4 sm:mb-5 pr-10">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {activeTab === "login" && "Đăng nhập tài khoản"}
              {activeTab === "register" && "Đăng ký tài khoản"}
              {activeTab === "forgot" &&
                (forgotStep === "email"
                  ? "Khôi phục mật khẩu"
                  : forgotStep === "otp"
                    ? "Xác thực mã OTP"
                    : forgotStep === "success"
                      ? "Hoàn tất đặt lại mật khẩu"
                      : "Thiết lập mật khẩu mới")}
            </h2>
            {activeTab === "forgot" && (
              <p className="text-xs text-slate-500 mt-1">
                {forgotStep === "email"
                  ? "Nhập email liên kết với tài khoản để nhận mã OTP bảo mật."
                  : forgotStep === "otp"
                    ? `Nhập mã OTP 6 chữ số vừa được gửi đến ${forgotEmail || "email của bạn"}.`
                    : forgotStep === "success"
                      ? "Mật khẩu của bạn đã được thay đổi thành công và bảo mật an toàn!"
                      : "Thiết lập mật khẩu mới có hiệu lực ngay lập tức để bảo vệ tài khoản của bạn."}
              </p>
            )}
          </div>
          {/* Thông báo Alert */}
          {errorMessage && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
              <i className="fa-solid fa-circle-exclamation shrink-0 text-sm"></i>
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2 animate-in fade-in">
              <i className="fa-solid fa-circle-check shrink-0 text-sm"></i>
              <span>{successMessage}</span>
            </div>
          )}

          {/* ================= 1. FORM ĐĂNG NHẬP ================= */}
          {activeTab === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-3">
              {/* Banner thông báo Đặt lại mật khẩu thành công */}
              {resetSuccessNotice && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <i className="fa-solid fa-circle-check text-emerald-600 mt-0.5 text-base shrink-0"></i>
                  <div className="space-y-0.5 flex-1">
                    <p className="font-bold text-emerald-900 flex items-center justify-between">
                      <span>🎉 Đặt lại mật khẩu thành công!</span>
                      <button
                        type="button"
                        onClick={() => setResetSuccessNotice("")}
                        className="text-slate-400 hover:text-slate-600 text-xs cursor-pointer p-0.5"
                        title="Đóng thông báo"
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>
                    </p>
                    <p className="text-[11.5px] leading-relaxed text-emerald-700">
                      {resetSuccessNotice}
                    </p>
                  </div>
                </div>
              )}

              {/* Số điện thoại hoặc Email */}
              <div>
                <label
                  className="block text-xs font-bold text-slate-700 mb-1"
                  htmlFor="modal-login-identifier"
                >
                  Số điện thoại hoặc Email
                </label>
                <div className="relative rounded-xl shadow-xs">
                  <input
                    id="modal-login-identifier"
                    type="text"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    required
                    placeholder="Nhập số điện thoại hoặc email"
                    className="block w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                  />
                </div>
              </div>

              {/* Mật khẩu & Quên mật khẩu */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    className="block text-xs font-bold text-slate-700"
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
                      setForgotSuccessNotice("");
                      setForgotEmail(
                        loginIdentifier && loginIdentifier.includes("@")
                          ? loginIdentifier
                          : "",
                      );
                    }}
                    className="text-xs text-brand-blue hover:text-brand-darkBlue hover:underline font-semibold cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative rounded-xl shadow-xs">
                  <input
                    id="modal-login-password"
                    type={showLoginPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu"
                    className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-10 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showLoginPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    <i
                      className={`fa-solid ${showLoginPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                    ></i>
                  </button>
                </div>
              </div>

              {/* Duy trì đăng nhập */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                  />
                  <span>Duy trì đăng nhập trong 30 ngày</span>
                </label>
              </div>

              {/* Nút Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập ngay</span>
                    <i className="fa-solid fa-arrow-right text-xs"></i>
                  </>
                )}
              </button>

              {/* Social Divider */}
              <div className="relative flex items-center justify-center my-3">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200"></div>
                </div>
                <div className="relative bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Hoặc tiếp tục với
                </div>
              </div>

              {/* Social Buttons */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 py-1.5 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer active:scale-95 disabled:opacity-60"
                  title="Đăng nhập nhanh với tài khoản Google"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                  className="flex items-center justify-center gap-2 py-1.5 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer active:scale-95"
                  title="Đăng nhập qua Facebook (sắp ra mắt)"
                  onClick={() =>
                    setErrorMessage(
                      "Phương thức đăng nhập qua Facebook sẽ sớm được hỗ trợ. Vui lòng đăng nhập bằng Google hoặc Email/SĐT.",
                    )
                  }
                >
                  <i className="fa-brands fa-facebook text-[#1877F2] text-sm"></i>
                  <span>Facebook</span>
                </button>

                <button
                  type="button"
                  className="flex items-center justify-center gap-2 py-1.5 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer active:scale-95"
                  title="Đăng nhập qua Apple ID (sắp ra mắt)"
                  onClick={() =>
                    setErrorMessage(
                      "Phương thức đăng nhập qua Apple ID sẽ sớm được hỗ trợ. Vui lòng đăng nhập bằng Google hoặc Email/SĐT.",
                    )
                  }
                >
                  <i className="fa-brands fa-apple text-slate-900 text-sm"></i>
                  <span>Apple</span>
                </button>
              </div>

              {/* Chuyển qua tab Đăng ký */}
              <div className="text-center pt-2.5 border-t border-slate-100 mt-3">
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
                    className="font-bold text-brand-blue hover:text-brand-darkBlue hover:underline transition-colors ml-1 cursor-pointer"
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
              className="space-y-2.5 sm:space-y-3"
            >
              {/* Hàng 1: Họ và tên & Số điện thoại */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label
                    className="block text-xs font-bold text-slate-700 mb-1"
                    htmlFor="modal-reg-name"
                  >
                    Họ và tên (CCCD/Hộ chiếu)
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <input
                      id="modal-reg-name"
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      required
                      placeholder="Nguyễn Văn A"
                      className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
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
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      required
                      placeholder="09xx xxx xxx"
                      className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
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
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                    placeholder="tenban@email.com"
                    className="block w-full rounded-xl border border-slate-200 px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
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
                        regProvince ? "text-brand-blue font-semibold" : "text-slate-500 font-normal"
                      } focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50 cursor-pointer`}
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
                        regDistrict ? "text-slate-800 font-medium" : "text-slate-500"
                      } focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50 cursor-pointer`}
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
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      placeholder="Nhập mật khẩu"
                      className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                      title={showRegPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      <i
                        className={`fa-solid ${showRegPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                      ></i>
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
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      required
                      placeholder="Nhập lại mật khẩu"
                      className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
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
                      <i
                        className={`fa-solid ${showRegConfirmPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                      ></i>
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
                    className="mt-0.5 rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                  />
                  <span className="text-[11px] text-slate-600 leading-snug">
                    Tôi đồng ý với{" "}
                    <a
                      href="#"
                      className="text-brand-blue font-semibold hover:underline"
                    >
                      Điều khoản
                    </a>{" "}
                    &{" "}
                    <a
                      href="#"
                      className="text-brand-blue font-semibold hover:underline"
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
                className="w-full py-2.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                    <span>Đang tạo tài khoản...</span>
                  </>
                ) : (
                  <span>Tạo tài khoản VietVoyage</span>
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
                    className="font-bold text-brand-blue hover:text-brand-darkBlue hover:underline transition-colors ml-1 cursor-pointer"
                  >
                    Đăng nhập ngay
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* ================= 3. QUY TRÌNH KHÔI PHỤC MẬT KHẨU QUA MÃ OTP ================= */}
          {activeTab === "forgot" && (
            <div className="space-y-3 sm:space-y-3.5">
              {/* Thanh tiến trình 3 bước trực quan */}
              <div className="flex items-center justify-between mb-3.5 px-1">
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === "email" ? "text-brand-blue" : "text-emerald-600"}`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === "email" ? "bg-brand-blue text-white shadow-xs" : "bg-emerald-100 text-emerald-700"}`}
                  >
                    {forgotStep === "email" ? "1" : "✓"}
                  </span>
                  <span>1. Nhập Email</span>
                </div>
                <div
                  className={`flex-1 h-0.5 mx-2 transition-all ${forgotStep !== "email" ? "bg-emerald-400" : "bg-slate-200"}`}
                ></div>
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === "otp" ? "text-brand-blue" : forgotStep === "new_password" || forgotStep === "success" ? "text-emerald-600" : "text-slate-400"}`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === "otp" ? "bg-brand-blue text-white shadow-xs" : forgotStep === "new_password" || forgotStep === "success" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}
                  >
                    {forgotStep === "new_password" || forgotStep === "success"
                      ? "✓"
                      : "2"}
                  </span>
                  <span>2. Nhập mã OTP</span>
                </div>
                <div
                  className={`flex-1 h-0.5 mx-2 transition-all ${forgotStep === "new_password" || forgotStep === "success" ? "bg-emerald-400" : "bg-slate-200"}`}
                ></div>
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === "new_password" ? "text-brand-blue" : forgotStep === "success" ? "text-emerald-600" : "text-slate-400"}`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === "success" ? "bg-emerald-100 text-emerald-700" : forgotStep === "new_password" ? "bg-brand-blue text-white shadow-xs" : "bg-slate-100 text-slate-400"}`}
                  >
                    {forgotStep === "success" ? "✓" : "3"}
                  </span>
                  <span>3. Đổi mật khẩu</span>
                </div>
              </div>

              {/* --- BƯỚC 1: NHẬP EMAIL --- */}
              {forgotStep === "email" && (
                <form
                  onSubmit={handleForgotPasswordSubmit}
                  className="space-y-3"
                >
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-slate-700 space-y-1">
                    <p className="font-bold text-brand-blue flex items-center gap-2">
                      <i className="fa-solid fa-envelope-circle-check text-sm"></i>
                      Xác thực tài khoản qua OTP:
                    </p>
                    <p className="text-[11.5px] leading-relaxed text-slate-600">
                      Nhập địa chỉ email tài khoản của bạn. Hệ thống sẽ gửi một{" "}
                      <strong>mã OTP gồm 6 chữ số</strong> về hòm thư để xác
                      minh.
                    </p>
                  </div>

                  <div>
                    <label
                      className="block text-xs font-bold text-slate-700 mb-1"
                      htmlFor="modal-forgot-email"
                    >
                      Địa chỉ Email tài khoản
                    </label>
                    <div className="relative rounded-xl shadow-xs">
                      <input
                        id="modal-forgot-email"
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        required
                        placeholder="tenban@email.com"
                        className="block w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                        <span>Đang gửi mã OTP đến email...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-paper-plane text-xs"></i>
                        <span>Gửi mã xác thực OTP</span>
                      </>
                    )}
                  </button>

                  <div className="text-center pt-2.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/login", {
                          replace: true,
                          state: location.state,
                        });
                        setActiveTab("login");
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-blue transition cursor-pointer"
                    >
                      <i className="fa-solid fa-arrow-left text-[11px]"></i>
                      <span>Quay lại Đăng nhập</span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 2: NHẬP MÃ OTP --- */}
              {forgotStep === "otp" && (
                <form
                  onSubmit={handleVerifyOtpSubmit}
                  className="space-y-3 animate-in fade-in"
                >
                  <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs text-slate-700">
                    <div className="flex items-start gap-2.5">
                      <i className="fa-solid fa-envelope-open-text text-brand-blue shrink-0 text-base mt-0.5"></i>
                      <div>
                        <p className="font-bold text-slate-900 mb-0.5">
                          Kiểm tra hộp thư của bạn
                        </p>
                        <p className="text-[11.5px] leading-relaxed text-slate-600">
                          Chúng tôi đã gửi mã xác thực OTP 6 chữ số đến địa chỉ:{" "}
                          <strong className="text-brand-blue">
                            {forgotEmail}
                          </strong>
                          .
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ô nhập mã OTP */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        className="block text-xs font-bold text-slate-700"
                        htmlFor="modal-otp-input"
                      >
                        Nhập mã xác thực OTP (6 chữ số)
                      </label>
                      <span
                        className={`text-[11.5px] font-bold ${otpTimer > 60 ? "text-brand-blue" : "text-rose-600 animate-pulse"}`}
                      >
                        <i className="fa-solid fa-stopwatch mr-1"></i>
                        {formatOtpTimer(otpTimer)}
                      </span>
                    </div>
                    <div className="relative rounded-xl shadow-xs">
                      <input
                        id="modal-otp-input"
                        type="text"
                        maxLength={6}
                        autoFocus
                        value={otpInput}
                        onChange={(e) =>
                          setOtpInput(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        required
                        placeholder="000000"
                        className="block w-full text-center tracking-[0.4em] font-mono text-xl sm:text-2xl font-black py-2.5 rounded-xl border border-slate-300 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/15 bg-white text-slate-900 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || otpInput.trim().length < 4}
                    className="w-full py-2.5 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                        <span>Đang kiểm tra mã OTP...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-shield-check text-xs"></i>
                        <span>Xác nhận mã OTP</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep("email");
                        setErrorMessage("");
                      }}
                      className="font-bold text-slate-600 hover:text-brand-blue transition cursor-pointer flex items-center gap-1"
                    >
                      <i className="fa-solid fa-arrow-left text-[10px]"></i>
                      <span>Đổi email khác</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleForgotPasswordSubmit}
                      disabled={isLoading}
                      className="font-bold text-brand-blue hover:text-brand-darkBlue hover:underline transition cursor-pointer flex items-center gap-1"
                    >
                      <i className="fa-solid fa-rotate-right text-[10px]"></i>
                      <span>Gửi lại mã OTP</span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 3: FORM THIẾT LẬP MẬT KHẨU MỚI --- */}
              {forgotStep === "new_password" && (
                <form
                  onSubmit={handleResetPasswordSubmit}
                  className="space-y-3 animate-in fade-in"
                >
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                    <i className="fa-solid fa-circle-check text-emerald-600 text-sm shrink-0"></i>
                    <span>
                      Đã xác thực thành công tài khoản <strong>{forgotEmail}</strong>. Vui lòng thiết lập mật khẩu mới.
                    </span>
                  </div>

                  {/* Mật khẩu mới & Xác nhận mật khẩu mới */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label
                        className="block text-xs font-bold text-slate-700 mb-1"
                        htmlFor="modal-reset-new-password"
                      >
                        Mật khẩu mới
                      </label>
                      <div className="relative rounded-xl shadow-xs">
                        <input
                          id="modal-reset-new-password"
                          type={showResetPassword ? "text" : "password"}
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          required
                          autoFocus
                          placeholder="Nhập mật khẩu mới"
                          className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowResetPassword(!showResetPassword)
                          }
                          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                          title={
                            showResetPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                          }
                        >
                          <i
                            className={`fa-solid ${showResetPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                          ></i>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className="block text-xs font-bold text-slate-700 mb-1"
                        htmlFor="modal-reset-confirm-password"
                      >
                        Xác nhận mật khẩu mới
                      </label>
                      <div className="relative rounded-xl shadow-xs">
                        <input
                          id="modal-reset-confirm-password"
                          type={showResetConfirmPassword ? "text" : "password"}
                          value={resetConfirmPassword}
                          onChange={(e) =>
                            setResetConfirmPassword(e.target.value)
                          }
                          required
                          placeholder="Nhập lại mật khẩu mới"
                          className="block w-full rounded-xl border border-slate-200 pl-3.5 pr-8 py-1.5 sm:py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowResetConfirmPassword(
                              !showResetConfirmPassword,
                            )
                          }
                          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                          title={
                            showResetConfirmPassword
                              ? "Ẩn mật khẩu"
                              : "Hiện mật khẩu"
                          }
                        >
                          <i
                            className={`fa-solid ${showResetConfirmPassword ? "fa-eye-slash" : "fa-eye"} text-xs`}
                          ></i>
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
                    className="w-full py-2.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <i className="fa-solid fa-circle-notch fa-spin"></i>
                        <span>Đang cập nhật mật khẩu...</span>
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check text-xs"></i>
                        <span>Xác nhận đổi mật khẩu mới</span>
                      </>
                    )}
                  </button>

                  <div className="text-center pt-2.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/login", {
                          replace: true,
                          state: location.state,
                        });
                        setActiveTab("login");
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-blue transition cursor-pointer"
                    >
                      <i className="fa-solid fa-arrow-left text-[11px]"></i>
                      <span>Quay lại Đăng nhập</span>
                    </button>
                  </div>
                </form>
              )}

              {/* --- BƯỚC 4: THÔNG BÁO ĐẶT LẠI MẬT KHẨU THÀNH CÔNG --- */}
              {forgotStep === "success" && (
                <div className="py-4 text-center space-y-4 animate-in zoom-in-95 duration-200">
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner ring-4 ring-emerald-50">
                    <i className="fa-solid fa-circle-check text-3xl animate-bounce"></i>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900">
                      Đặt lại mật khẩu thành công!
                    </h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                      Mật khẩu của tài khoản{" "}
                      <strong className="text-slate-900 font-bold">
                        {forgotEmail}
                      </strong>{" "}
                      đã được cập nhật thành công và mã hóa an toàn trên hệ
                      thống.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200/90 text-xs text-emerald-800 text-left flex items-start gap-2.5 max-w-md mx-auto">
                    <i className="fa-solid fa-shield-halved text-emerald-600 mt-0.5 text-base shrink-0"></i>
                    <div className="text-[11.5px] leading-relaxed">
                      <p className="font-bold text-emerald-900 mb-0.5">
                        Tài khoản đã sẵn sàng hoạt động
                      </p>
                      <p>
                        Tất cả các phiên làm việc cũ đã được bảo vệ. Bây giờ bạn
                        có thể sử dụng mật khẩu mới để đăng nhập ngay lập tức.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 max-w-md mx-auto space-y-2.5">
                    <button
                      type="button"
                      onClick={handleGoToLoginAfterReset}
                      className="w-full py-2.5 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
                    >
                      <i className="fa-solid fa-right-to-bracket text-xs"></i>
                      <span>Đăng nhập ngay</span>
                    </button>

                    <p className="text-[11.5px] text-slate-500 flex items-center justify-center gap-1.5">
                      <i className="fa-solid fa-clock-rotate-left text-xs text-slate-400"></i>
                      <span>
                        Tự động chuyển về màn hình đăng nhập sau{" "}
                        <strong className="text-brand-blue font-bold">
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
          <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-slate-500 text-[10.5px]">
            <div className="flex items-center gap-1.5">
              <i className="fa-solid fa-lock text-emerald-600 text-xs"></i>
              <span>Bảo mật thông tin tài khoản an toàn tuyệt đối</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-brand-blue">
              <i className="fa-solid fa-shield-heart text-xs"></i>
              <span>An toàn thông tin 100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
