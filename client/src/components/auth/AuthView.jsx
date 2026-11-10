import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function AuthView({
  onLoginSuccess,
  onBackToHome,
  initialTab = 'login'
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(initialTab); // 'login' | 'register' | 'forgot' | 'reset'

  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(location.search);
      const tabParam = searchParams.get('tab');
      const tokenParam = searchParams.get('token');
      const emailParam = searchParams.get('email');

      if (tokenParam || tabParam === 'reset' || location.pathname.includes('/reset-password') || initialTab === 'reset') {
        setActiveTab('forgot');
        setForgotStep('new_password');
        if (tokenParam) {
          setResetToken(tokenParam);
          setOtpInput(tokenParam);
        }
        if (emailParam) setForgotEmail(emailParam);
      } else if (tabParam === 'forgot' || location.pathname.includes('/forgot-password') || initialTab === 'forgot') {
        setActiveTab('forgot');
        setForgotStep('email');
        if (emailParam) setForgotEmail(emailParam);
      } else if (tabParam === 'register' || location.pathname.includes('/register') || initialTab === 'register') {
        setActiveTab('register');
      } else {
        setActiveTab(initialTab || 'login');
      }
    } catch {
      setActiveTab(initialTab || 'login');
    }
    setErrorMessage('');
    setSuccessMessage('');
  }, [initialTab, location.pathname, location.search]);
  
  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('khachhang@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regReferral, setRegReferral] = useState('');
  const [regRole, setRegRole] = useState('CONSUMER');
  const [agreeTerms, setAgreeTerms] = useState(true);

  // Đánh giá độ mạnh mật khẩu đăng ký: tối thiểu 6 ký tự, gồm chữ hoa, thường, số, ký tự đặc biệt
  const regStrength = {
    length: regPassword.length >= 6,
    hasUpper: /[A-Z]/.test(regPassword),
    hasLower: /[a-z]/.test(regPassword),
    hasNumber: /[0-9]/.test(regPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(regPassword),
  };
  regStrength.allValid = regStrength.length && regStrength.hasUpper && regStrength.hasLower && regStrength.hasNumber && regStrength.hasSpecial;

  // Forgot Password & OTP state
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'otp' | 'new_password'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccessNotice, setForgotSuccessNotice] = useState('');
  const [devResetToken, setDevResetToken] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpTimer, setOtpTimer] = useState(600); // 10 phút (600s)

  // Đếm ngược thời gian hết hạn OTP (10 phút)
  useEffect(() => {
    let interval = null;
    if (activeTab === 'forgot' && forgotStep === 'otp' && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTab, forgotStep, otpTimer]);

  const formatOtpTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Reset Password state
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);
  const [tokenStatus, setTokenStatus] = useState(null); // 'checking' | 'valid' | 'invalid' | null
  const [tokenInfoMessage, setTokenInfoMessage] = useState('');

  // Tự động kiểm tra tính hợp lệ của token khi chuyển sang tab reset và có token
  useEffect(() => {
    if (activeTab === 'reset' && resetToken.trim()) {
      let isMounted = true;
      setTokenStatus('checking');

      fetch(`/api/v1/auth/verify-reset-token?token=${encodeURIComponent(resetToken.trim())}`)
        .then(res => res.json())
        .then(data => {
          if (!isMounted) return;
          if (data.valid) {
            setTokenStatus('valid');
            setTokenInfoMessage(data.message || 'Mã xác nhận hợp lệ. Bạn có thể tiến hành thiết lập mật khẩu mới bên dưới.');
            if (data.email) setForgotEmail(data.email);
          } else {
            setTokenStatus('invalid');
            setTokenInfoMessage(data.message || 'Mã xác nhận không hợp lệ hoặc đã hết hạn.');
          }
        })
        .catch(() => {
          if (!isMounted) return;
          setTokenStatus(null);
        });

      return () => { isMounted = false; };
    } else {
      setTokenStatus(null);
      setTokenInfoMessage('');
    }
  }, [activeTab, resetToken]);

  // Đánh giá độ mạnh mật khẩu đặt lại mới:
  const resetStrength = {
    length: resetNewPassword.length >= 6,
    hasUpper: /[A-Z]/.test(resetNewPassword),
    hasLower: /[a-z]/.test(resetNewPassword),
    hasNumber: /[0-9]/.test(resetNewPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(resetNewPassword),
  };
  resetStrength.allValid = resetStrength.length && resetStrength.hasUpper && resetStrength.hasLower && resetStrength.hasNumber && resetStrength.hasSpecial;

  // Loading & error
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Xử lý Đăng Nhập qua Identity Service
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginIdentifier.trim(),
          password: loginPassword
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.');
      }

      setSuccessMessage('Đăng nhập thành công! Đang chuyển hướng...');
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
    setErrorMessage('');
    setSuccessMessage('');

    if (!regStrength.allValid) {
      if (!regStrength.length) {
        setErrorMessage('Mật khẩu phải có độ dài tối thiểu 6 ký tự.');
      } else if (!regStrength.hasUpper) {
        setErrorMessage('Mật khẩu phải chứa ít nhất 1 chữ cái in hoa (A-Z).');
      } else if (!regStrength.hasLower) {
        setErrorMessage('Mật khẩu phải chứa ít nhất 1 chữ cái thường (a-z).');
      } else if (!regStrength.hasNumber) {
        setErrorMessage('Mật khẩu phải chứa ít nhất 1 chữ số (0-9).');
      } else if (!regStrength.hasSpecial) {
        setErrorMessage('Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).');
      }
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regFullName.trim().toUpperCase(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
          role: regRole
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Đăng ký tài khoản thất bại.');
      }

      setSuccessMessage('🎉 Đăng ký tài khoản thành công! Tự động đăng nhập...');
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
    setErrorMessage('');
    setSuccessMessage('');
    setForgotSuccessNotice('');
    setDevResetToken('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() })
      });

      const data = await res.json();
      const msg = data.message || 'Nếu email của bạn tồn tại trong hệ thống, chúng tôi đã gửi một mã OTP đến đó. Vui lòng kiểm tra hộp thư.';
      setForgotSuccessNotice(msg);
      setSuccessMessage(msg);

      if (data.resetToken) {
        setDevResetToken(data.resetToken);
      }

      // Tự động chuyển sang bước nhập mã OTP
      setForgotStep('otp');
      setOtpTimer(600);
      setOtpInput('');
    } catch (err) {
      setErrorMessage(err.message || 'Có lỗi xảy ra khi yêu cầu đặt lại mật khẩu.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Xử lý Xác thực mã OTP 6 chữ số
  const handleVerifyOtpSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const cleanOtp = (otpInput || '').trim().replace(/\s+/g, '');
    if (!cleanOtp) {
      setErrorMessage('Vui lòng nhập mã OTP gồm 6 chữ số.');
      return;
    }
    if (cleanOtp.length < 4) {
      setErrorMessage('Mã OTP không hợp lệ (tối thiểu 6 chữ số).');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/auth/verify-reset-token?token=${encodeURIComponent(cleanOtp)}&email=${encodeURIComponent(forgotEmail.trim())}`);
      const data = await res.json();

      if (!res.ok || !data.valid) {
        throw new Error(data.message || 'Mã OTP không chính xác hoặc đã hết hạn.');
      }

      setResetToken(cleanOtp);
      setForgotStep('new_password');
      setSuccessMessage('✓ Xác thực OTP thành công! Mời bạn thiết lập mật khẩu mới bên dưới.');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Xử lý Xác nhận Đặt lại mật khẩu mới
  const handleResetPasswordSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const activeCode = resetToken.trim() || otpInput.trim().replace(/\s+/g, '');
    if (!activeCode) {
      setErrorMessage('Mã OTP xác nhận không được để trống.');
      return;
    }

    if (!resetStrength.allValid) {
      if (!resetStrength.length) {
        setErrorMessage('Mật khẩu mới phải có độ dài tối thiểu 6 ký tự.');
      } else if (!resetStrength.hasUpper) {
        setErrorMessage('Mật khẩu mới phải chứa ít nhất 1 chữ cái in hoa (A-Z).');
      } else if (!resetStrength.hasLower) {
        setErrorMessage('Mật khẩu mới phải chứa ít nhất 1 chữ cái thường (a-z).');
      } else if (!resetStrength.hasNumber) {
        setErrorMessage('Mật khẩu mới phải chứa ít nhất 1 chữ số (0-9).');
      } else if (!resetStrength.hasSpecial) {
        setErrorMessage('Mật khẩu mới phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).');
      }
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: activeCode,
          newPassword: resetNewPassword,
          confirmPassword: resetConfirmPassword
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Đặt lại mật khẩu thất bại.');
      }

      setSuccessMessage('🎉 Đặt lại mật khẩu thành công! Đang chuyển hướng về màn hình đăng nhập...');
      setTimeout(() => {
        setLoginIdentifier(forgotEmail || loginIdentifier);
        setLoginPassword('');
        setActiveTab('login');
        setForgotStep('email');
        setOtpInput('');
        setForgotSuccessNotice('');
        setDevResetToken('');
        setResetToken('');
        setResetNewPassword('');
        setResetConfirmPassword('');
      }, 1500);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Điền nhanh thông tin test demo
  const handleQuickFill = (role) => {
    setActiveTab('login');
    setErrorMessage('');
    if (role === 'CONSUMER') {
      setLoginIdentifier('khachhang@gmail.com');
      setLoginPassword('123');
    } else if (role === 'PROVIDER') {
      setLoginIdentifier('provider@danang.vn');
      setLoginPassword('provider');
    } else if (role === 'ADMIN') {
      setLoginIdentifier('admin@dulich.vn');
      setLoginPassword('admin');
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      {/* Nút quay lại trang chủ nếu ở chế độ xem riêng */}
      {onBackToHome && (
        <div className="max-w-7xl mx-auto w-full mb-4">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-brand-blue hover:text-brand-darkBlue bg-white rounded-lg border border-slate-200 shadow-2xs transition"
          >
            <i className="fa-solid fa-arrow-left"></i>
            <span>Về Trang chủ</span>
          </button>
        </div>
      )}

      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* ================= CỘT TRÁI: ĐẶC QUYỀN HỘI VIÊN & HÌNH ẢNH TRUYỀN CẢM HỨNG ================= */}
        <section className="lg:col-span-5 hidden lg:flex flex-col justify-between rounded-2xl overflow-hidden relative shadow-lg bg-brand-blue min-h-[660px]">
          {/* Ảnh nền Vịnh Hạ Long */}
          <div className="absolute inset-0 z-0">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAT9wg0XlSRSeHcSMgqZy6r5vvauzmzpaVGiuMpTP71_oF2qZox4LyU6BQppXK49k6JzBRoajpcp8T-koG1bW5KHLk5uHwT7XaU04fj1vWkrZn8RrcDVuip78MMLPXAMUjFaYwOe78wFBykcQljQVrhZiSah6f551IVgp8X7EsErLuV702q1Rv__SoJYipOV_21pQ0wGPwjXKMNSrnYDA6kBwue9NkvMfVunVzHuDo"
              alt="Hạ Long Bay Sunset"
              className="w-full h-full object-cover object-center filter brightness-[0.72]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-brand-darkBlue/60 to-brand-blue/40 mix-blend-multiply"></div>
          </div>

          {/* Nội dung bên trên */}
          <div className="relative z-10 p-8 xl:p-10 text-white flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white w-max">
              <i className="fa-solid fa-award text-amber-400 text-sm"></i>
              <span className="text-xs font-bold tracking-wider uppercase text-amber-300">
                Hội viên VoyageRewards
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl xl:text-4xl font-black text-white tracking-tight leading-tight">
                Chào mừng bạn đến với <span className="text-amber-300">VietVoyage</span>
              </h1>
              <p className="text-sm text-blue-100/90 leading-relaxed max-w-md">
                Hành trình vạn dặm khởi đầu tại đây. Đăng nhập để mở khóa hàng ngàn chuyến đi chất lượng cao và đặc quyền thành viên cao cấp.
              </p>
            </div>

            {/* Checklist 4 đặc quyền thành viên */}
            <div className="mt-4 space-y-4 pt-4 border-t border-white/15">
              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 text-amber-300">
                  <i className="fa-solid fa-plane-departure text-sm"></i>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Tích lũy dặm bay & đêm phòng</h2>
                  <p className="text-xs text-blue-100/80">Quy đổi vé máy bay 0Đ cùng hơn 1.000 điểm đối tác toàn cầu.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 text-amber-300">
                  <i className="fa-solid fa-percent text-sm"></i>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Ưu đãi độc quyền Flash Sale tới 50%</h2>
                  <p className="text-xs text-blue-100/80">Nhận thông báo sớm các chương trình kích cầu du lịch mỗi tuần.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 text-amber-300">
                  <i className="fa-solid fa-clock-rotate-left text-sm"></i>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Giữ chỗ máy bay & tour miễn phí 24h</h2>
                  <p className="text-xs text-blue-100/80">Khóa giá tour tốt không sợ tăng giá trước khi hoàn tất thanh toán.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 text-amber-300">
                  <i className="fa-solid fa-headset text-sm"></i>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">Hỗ trợ ưu tiên chuyên biệt 24/7</h2>
                  <p className="text-xs text-blue-100/80">Đội ngũ chuyên viên tư vấn lịch trình nhanh chóng qua hotline riêng.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card đánh giá khách hàng bên dưới */}
          <div className="relative z-10 p-6 m-6 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/15 text-white">
            <div className="flex items-center gap-1 mb-2 text-amber-400">
              <i className="fa-solid fa-star text-xs"></i>
              <i className="fa-solid fa-star text-xs"></i>
              <i className="fa-solid fa-star text-xs"></i>
              <i className="fa-solid fa-star text-xs"></i>
              <i className="fa-solid fa-star text-xs"></i>
              <span className="ml-2 text-xs text-slate-200 font-bold">5.0 / 5.0 (Hơn 120.000 đánh giá)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-100 italic">
              "Hệ thống đặt vé máy bay và giữ chỗ cực kỳ mượt mà, dịch vụ hỗ trợ của VietVoyage chuyên nghiệp vượt mong đợi trong chuyến công tác vừa qua."
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-bold text-white">Trần Hải Đăng — Hội viên Bạch Kim</span>
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <i className="fa-solid fa-circle-check"></i> Đã xác thực
              </span>
            </div>
          </div>
        </section>

        {/* ================= CỘT PHẢI: FORM ĐĂNG NHẬP / TẠO TÀI KHOẢN INTERACTIVE ================= */}
        <section className="lg:col-span-7 flex flex-col justify-center">
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-10 border border-slate-200/80 transition-all">
            
            {/* Header Form */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    {activeTab === 'login' && 'Đăng nhập tài khoản'}
                    {activeTab === 'register' && 'Đăng ký tài khoản'}
                    {activeTab === 'forgot' && (
                      forgotStep === 'email' ? 'Khôi phục mật khẩu' :
                      forgotStep === 'otp' ? 'Xác thực mã OTP' : 'Thiết lập mật khẩu mới'
                    )}
                    {activeTab === 'reset' && 'Đặt lại mật khẩu mới'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {activeTab === 'login' && 'Nhập thông tin bên dưới để tiếp tục trải nghiệm cùng VietVoyage.'}
                    {activeTab === 'register' && 'Gia nhập VoyageRewards ngay hôm nay và nhận ưu đãi giảm tới 50%.'}
                    {activeTab === 'forgot' && (
                      forgotStep === 'email' ? 'Nhập email liên kết với tài khoản để nhận mã OTP bảo mật.' :
                      forgotStep === 'otp' ? `Nhập mã OTP 6 chữ số vừa được gửi đến ${forgotEmail || 'email của bạn'}.` :
                      'Thiết lập mật khẩu mới có hiệu lực ngay lập tức (Bảo mật Bcrypt).'
                    )}
                    {activeTab === 'reset' && 'Thiết lập mật khẩu mới có hiệu lực ngay lập tức (Bảo mật Bcrypt).'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center">
                  <i className="fa-solid fa-shield-halved text-lg"></i>
                </div>
              </div>
            </div>

            {/* Thông báo Alert */}
            {errorMessage && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2.5 animate-in fade-in">
                <i className="fa-solid fa-circle-exclamation shrink-0 text-sm"></i>
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs flex items-center gap-2.5 animate-in fade-in">
                <i className="fa-solid fa-circle-check shrink-0 text-sm"></i>
                <span>{successMessage}</span>
              </div>
            )}

            {/* Quick Demo Bar */}
            {activeTab === 'login' && (
              <div className="mb-5 p-3 rounded-xl bg-blue-50/70 border border-blue-200/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-brand-blue uppercase tracking-wider flex items-center gap-1.5">
                    <i className="fa-solid fa-bolt text-brand-yellow"></i>
                    Đăng nhập nhanh theo vai trò (Demo SOA):
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('CONSUMER')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-100/80 border border-blue-200 text-[11px] font-bold text-slate-700 text-center transition"
                  >
                    👤 Khách Hàng
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('PROVIDER')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-100/80 border border-blue-200 text-[11px] font-bold text-indigo-700 text-center transition"
                  >
                    🏢 Đối Tác
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('ADMIN')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-100/80 border border-blue-200 text-[11px] font-bold text-rose-700 text-center transition"
                  >
                    🛡️ Quản Trị Viên
                  </button>
                </div>
              </div>
            )}

            {/* ================= 1. FORM ĐĂNG NHẬP ================= */}
            {activeTab === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Số điện thoại hoặc Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-login-identifier">
                    Số điện thoại hoặc Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <i className="fa-solid fa-at text-xs"></i>
                    </div>
                    <input
                      id="view-login-identifier"
                      type="text"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="0912345678 hoặc traveler@vietvoyage.vn"
                      required
                      className="block w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    />
                  </div>
                </div>

                {/* Mật khẩu & Nút Toggle */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700" htmlFor="view-login-password">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('forgot');
                        setErrorMessage('');
                        setSuccessMessage('');
                        setForgotSuccessNotice('');
                        setForgotEmail(loginIdentifier && loginIdentifier.includes('@') ? loginIdentifier : '');
                      }}
                      className="text-xs text-brand-blue hover:text-brand-darkBlue hover:underline font-semibold cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <i className="fa-solid fa-lock text-xs"></i>
                    </div>
                    <input
                      id="view-login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Nhập mật khẩu của bạn"
                      required
                      className="block w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600"
                      title={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      <i className={`fa-solid ${showLoginPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                    </button>
                  </div>
                </div>

                {/* Duy trì đăng nhập */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600">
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
                  className="w-full py-3 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin"></i>
                      <span>Đang xác thực qua Identity Service...</span>
                    </>
                  ) : (
                    <>
                      <span>Đăng nhập ngay</span>
                      <i className="fa-solid fa-arrow-right text-xs"></i>
                    </>
                  )}
                </button>

                {/* Social Divider */}
                <div className="relative flex items-center justify-center my-4">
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
                    className="flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" fill="#4285F4"></path>
                      <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" fill="#34A853"></path>
                      <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.16 0 9.94 0 12s.45 3.84 1.25 5.42l4.03-3.15z" fill="#FBBC05"></path>
                      <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" fill="#EA4335"></path>
                    </svg>
                    <span>Google</span>
                  </button>

                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs"
                  >
                    <i className="fa-brands fa-facebook text-[#1877F2] text-sm"></i>
                    <span>Facebook</span>
                  </button>

                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition text-xs font-semibold text-slate-700 shadow-2xs"
                  >
                    <i className="fa-brands fa-apple text-slate-900 text-sm"></i>
                    <span>Apple</span>
                  </button>
                </div>

                {/* Thông báo nếu chưa có tài khoản thì đăng ký */}
                <div className="text-center pt-4 border-t border-slate-100 mt-5">
                  <p className="text-xs text-slate-600">
                    Chưa có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => { setActiveTab('register'); setErrorMessage(''); }}
                      className="font-bold text-brand-blue hover:text-brand-darkBlue hover:underline transition-colors ml-1"
                    >
                      Đăng ký ngay
                    </button>
                  </p>
                </div>
              </form>
            )}

            {/* ================= 2. FORM ĐĂNG KÝ ================= */}
            {activeTab === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                {/* Họ và tên */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-name">
                    Họ và tên (như trên CCCD/Hộ chiếu) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <i className="fa-solid fa-id-card text-xs"></i>
                    </div>
                    <input
                      id="view-reg-name"
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="NGUYEN VAN A"
                      required
                      className="block w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-800 uppercase focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    />
                  </div>
                </div>

                {/* SĐT & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-phone">
                      Số điện thoại <span className="text-red-500">*</span>
                    </label>
                    <div className="relative rounded-xl shadow-xs">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <i className="fa-solid fa-phone text-xs"></i>
                      </div>
                      <input
                        id="view-reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="09xx xxx xxx"
                        required
                        className="block w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-email">
                      Địa chỉ Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative rounded-xl shadow-xs">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <i className="fa-solid fa-envelope text-xs"></i>
                      </div>
                      <input
                        id="view-reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="tenban@email.com"
                        required
                        className="block w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                      />
                    </div>
                  </div>
                </div>

                {/* Mật khẩu & Nhập lại */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-password">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative rounded-xl shadow-xs">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <i className="fa-solid fa-lock text-xs"></i>
                      </div>
                      <input
                        id="view-reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mật khẩu mạnh (A-Z, a-z, 0-9, @#...)"
                        required
                        className="block w-full rounded-xl border border-slate-200 pl-9 pr-9 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                        title={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        <i className={`fa-solid ${showRegPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-password-confirm">
                      Xác nhận mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative rounded-xl shadow-xs">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <i className="fa-solid fa-lock text-xs"></i>
                      </div>
                      <input
                        id="view-reg-password-confirm"
                        type={showRegConfirmPassword ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Nhập lại mật khẩu"
                        required
                        className="block w-full rounded-xl border border-slate-200 pl-9 pr-9 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 focus:outline-none"
                        title={showRegConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        <i className={`fa-solid ${showRegConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thanh kiểm tra tiêu chí mật khẩu an toàn */}
                {regPassword.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1.5 animate-in fade-in">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700 flex items-center gap-1.5">
                        <i className="fa-solid fa-shield-halved text-brand-blue"></i>
                        Tiêu chuẩn mật khẩu an toàn (Bcrypt):
                      </span>
                      <span className={`font-bold ${regStrength.allValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {regStrength.allValid ? '✓ Đạt chuẩn an toàn' : 'Chưa đạt yêu cầu'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-[10.5px]">
                      <span className={`flex items-center gap-1.5 ${regStrength.length ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                        <i className={`fa-solid ${regStrength.length ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                        Tối thiểu 6 ký tự
                      </span>
                      <span className={`flex items-center gap-1.5 ${regStrength.hasUpper ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                        <i className={`fa-solid ${regStrength.hasUpper ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                        Chữ in hoa (A-Z)
                      </span>
                      <span className={`flex items-center gap-1.5 ${regStrength.hasLower ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                        <i className={`fa-solid ${regStrength.hasLower ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                        Chữ thường (a-z)
                      </span>
                      <span className={`flex items-center gap-1.5 ${regStrength.hasNumber ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                        <i className={`fa-solid ${regStrength.hasNumber ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                        Chữ số (0-9)
                      </span>
                      <span className={`flex items-center gap-1.5 ${regStrength.hasSpecial ? 'text-emerald-600 font-semibold' : 'text-slate-400'} col-span-2 sm:col-span-1`}>
                        <i className={`fa-solid ${regStrength.hasSpecial ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                        Ký tự đặc biệt (!@#...)
                      </span>
                    </div>
                  </div>
                )}

                {/* Loại tài khoản (Role) & Mã giới thiệu */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Loại tài khoản
                    </label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    >
                      <option value="CONSUMER">👤 Khách hàng du lịch</option>
                      <option value="PROVIDER">🏢 Đối tác / Chủ cơ sở lưu trú</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reg-referral">
                      Mã giới thiệu (Nếu có)
                    </label>
                    <input
                      id="view-reg-referral"
                      type="text"
                      value={regReferral}
                      onChange={(e) => setRegReferral(e.target.value)}
                      placeholder="VD: VOYAGE2026"
                      className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 uppercase focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                    />
                  </div>
                </div>

                {/* Checkbox điều khoản */}
                <div className="pt-1">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                    />
                    <span className="text-[11px] text-slate-600 leading-snug">
                      Tôi đồng ý với các <a href="#" className="text-brand-blue font-semibold hover:underline">Điều khoản sử dụng</a> và <a href="#" className="text-brand-blue font-semibold hover:underline">Chính sách bảo mật thông tin</a> của VietVoyage.
                    </span>
                  </label>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin"></i>
                      <span>Đang tạo tài khoản...</span>
                    </>
                  ) : (
                    <>
                      <span>Tạo tài khoản VietVoyage</span>
                      <i className="fa-solid fa-user-check text-xs"></i>
                    </>
                  )}
                </button>

                {/* Thông báo nếu đã có tài khoản thì đăng nhập */}
                <div className="text-center pt-4 border-t border-slate-100 mt-5">
                  <p className="text-xs text-slate-600">
                    Đã có tài khoản?{' '}
                    <button
                      type="button"
                      onClick={() => { setActiveTab('login'); setErrorMessage(''); }}
                      className="font-bold text-brand-blue hover:text-brand-darkBlue hover:underline transition-colors ml-1"
                    >
                      Đăng nhập ngay
                    </button>
                  </p>
                </div>
              </form>
            )}

            {/* ================= 3. QUY TRÌNH KHÔI PHỤC MẬT KHẨU QUA MÃ OTP ================= */}
            {(activeTab === 'forgot' || activeTab === 'reset') && (
              <div className="space-y-4">
                {/* Thanh tiến trình 3 bước trực quan */}
                <div className="flex items-center justify-between mb-5 px-1">
                  <div className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === 'email' ? 'text-brand-blue' : 'text-emerald-600'}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === 'email' ? 'bg-brand-blue text-white shadow-xs' : 'bg-emerald-100 text-emerald-700'}`}>
                      {forgotStep === 'email' ? '1' : '✓'}
                    </span>
                    <span>1. Nhập Email</span>
                  </div>
                  <div className={`flex-1 h-0.5 mx-2 transition-all ${forgotStep !== 'email' ? 'bg-emerald-400' : 'bg-slate-200'}`}></div>
                  <div className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === 'otp' ? 'text-brand-blue' : (forgotStep === 'new_password' ? 'text-emerald-600' : 'text-slate-400')}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === 'otp' ? 'bg-brand-blue text-white shadow-xs' : (forgotStep === 'new_password' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400')}`}>
                      {forgotStep === 'new_password' ? '✓' : '2'}
                    </span>
                    <span>2. Nhập mã OTP</span>
                  </div>
                  <div className={`flex-1 h-0.5 mx-2 transition-all ${forgotStep === 'new_password' ? 'bg-emerald-400' : 'bg-slate-200'}`}></div>
                  <div className={`flex items-center gap-1.5 text-xs font-bold ${forgotStep === 'new_password' ? 'text-brand-blue' : 'text-slate-400'}`}>
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10.5px] font-black ${forgotStep === 'new_password' ? 'bg-brand-blue text-white shadow-xs' : 'bg-slate-100 text-slate-400'}`}>
                      3
                    </span>
                    <span>3. Đổi mật khẩu</span>
                  </div>
                </div>

                {/* --- BƯỚC 1: NHẬP EMAIL --- */}
                {forgotStep === 'email' && (
                  <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-slate-700 space-y-1.5">
                      <p className="font-bold text-brand-blue flex items-center gap-2">
                        <i className="fa-solid fa-envelope-circle-check text-sm"></i>
                        Xác thực tài khoản qua OTP:
                      </p>
                      <p className="text-[11.5px] leading-relaxed text-slate-600">
                        Nhập địa chỉ email tài khoản của bạn. Hệ thống sẽ gửi một <strong>mã OTP gồm 6 chữ số</strong> về hòm thư để xác minh.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-forgot-email">
                        Địa chỉ Email tài khoản <span className="text-red-500">*</span>
                      </label>
                      <div className="relative rounded-xl shadow-xs">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                          <i className="fa-solid fa-envelope text-xs"></i>
                        </div>
                        <input
                          id="view-forgot-email"
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value)}
                          placeholder="tenban@email.com hoặc khachhang@gmail.com"
                          required
                          className="block w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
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

                    <div className="text-center pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => { setActiveTab('login'); setErrorMessage(''); setSuccessMessage(''); }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-blue transition cursor-pointer"
                      >
                        <i className="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Quay lại Đăng nhập</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* --- BƯỚC 2: NHẬP MÃ OTP --- */}
                {forgotStep === 'otp' && (
                  <form onSubmit={handleVerifyOtpSubmit} className="space-y-4 animate-in fade-in">
                    <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200/80 text-xs text-slate-700">
                      <div className="flex items-start gap-2.5">
                        <i className="fa-solid fa-envelope-open-text text-brand-blue shrink-0 text-base mt-0.5"></i>
                        <div>
                          <p className="font-bold text-slate-900 mb-0.5">Kiểm tra hộp thư của bạn</p>
                          <p className="text-[11.5px] leading-relaxed text-slate-600">
                            Chúng tôi đã gửi mã xác thực OTP 6 chữ số đến địa chỉ: <strong className="text-brand-blue">{forgotEmail}</strong>.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Ô nhập mã OTP */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-700" htmlFor="view-otp-input">
                          Nhập mã xác thực OTP (6 chữ số) <span className="text-red-500">*</span>
                        </label>
                        <span className={`text-[11.5px] font-bold ${otpTimer > 60 ? 'text-brand-blue' : 'text-rose-600 animate-pulse'}`}>
                          <i className="fa-solid fa-stopwatch mr-1"></i>
                          {formatOtpTimer(otpTimer)}
                        </span>
                      </div>
                      <div className="relative rounded-xl shadow-xs">
                        <input
                          id="view-otp-input"
                          type="text"
                          maxLength={6}
                          autoFocus
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="------"
                          required
                          className="block w-full text-center tracking-[0.4em] font-mono text-2xl font-black py-3 rounded-xl border border-slate-300 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/15 bg-white text-slate-900 placeholder:text-slate-300 transition"
                        />
                      </div>
                    </div>

                    {/* Phím tắt tiện lợi cho môi trường Demo */}
                    {devResetToken && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs">
                        <span className="text-amber-800 text-[11px] font-medium">
                          <i className="fa-solid fa-flask text-amber-600 mr-1"></i>
                          Mã OTP thử nghiệm: <strong className="font-mono">{devResetToken}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setOtpInput(devResetToken)}
                          className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10.5px] font-bold transition cursor-pointer"
                        >
                          Điền nhanh
                        </button>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading || otpInput.trim().length < 4}
                      className="w-full py-3 px-6 rounded-xl bg-brand-blue hover:bg-brand-darkBlue text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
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

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <button
                        type="button"
                        onClick={() => { setForgotStep('email'); setErrorMessage(''); }}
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
                {forgotStep === 'new_password' && (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5 animate-in fade-in">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <i className="fa-solid fa-circle-check text-emerald-600 text-sm"></i>
                        <span>Đã xác minh OTP hợp lệ cho <strong>{forgotEmail}</strong></span>
                      </div>
                      <span className="text-[10.5px] px-2 py-0.5 bg-emerald-200/70 text-emerald-800 rounded font-bold font-mono">
                        OTP: {resetToken || otpInput}
                      </span>
                    </div>

                    {/* Mật khẩu mới & Xác nhận mật khẩu mới */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reset-new-password">
                          Mật khẩu mới <span className="text-red-500">*</span>
                        </label>
                        <div className="relative rounded-xl shadow-xs">
                          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <i className="fa-solid fa-lock text-xs"></i>
                          </div>
                          <input
                            id="view-reset-new-password"
                            type={showResetPassword ? 'text' : 'password'}
                            value={resetNewPassword}
                            onChange={(e) => setResetNewPassword(e.target.value)}
                            placeholder="Mật khẩu mạnh (A-Z, 0-9, @#...)"
                            required
                            autoFocus
                            className="block w-full rounded-xl border border-slate-200 pl-9 pr-9 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetPassword(!showResetPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                            title={showResetPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            <i className={`fa-solid ${showResetPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="view-reset-confirm-password">
                          Xác nhận mật khẩu mới <span className="text-red-500">*</span>
                        </label>
                        <div className="relative rounded-xl shadow-xs">
                          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <i className="fa-solid fa-lock text-xs"></i>
                          </div>
                          <input
                            id="view-reset-confirm-password"
                            type={showResetConfirmPassword ? 'text' : 'password'}
                            value={resetConfirmPassword}
                            onChange={(e) => setResetConfirmPassword(e.target.value)}
                            placeholder="Nhập lại mật khẩu mới"
                            required
                            className="block w-full rounded-xl border border-slate-200 pl-9 pr-9 py-2 text-xs sm:text-sm text-slate-800 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 bg-slate-50/50"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetConfirmPassword(!showResetConfirmPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                            title={showResetConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            <i className={`fa-solid ${showResetConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`}></i>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Thanh kiểm tra tiêu chuẩn mật khẩu an toàn */}
                    {resetNewPassword.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1.5 animate-in fade-in">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-700 flex items-center gap-1.5">
                            <i className="fa-solid fa-shield-halved text-brand-blue"></i>
                            Tiêu chuẩn mật khẩu an toàn (Bcrypt):
                          </span>
                          <span className={`font-bold ${resetStrength.allValid ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {resetStrength.allValid ? '✓ Đạt chuẩn an toàn' : 'Chưa đạt yêu cầu'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 text-[10.5px]">
                          <span className={`flex items-center gap-1.5 ${resetStrength.length ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                            <i className={`fa-solid ${resetStrength.length ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                            Tối thiểu 6 ký tự
                          </span>
                          <span className={`flex items-center gap-1.5 ${resetStrength.hasUpper ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                            <i className={`fa-solid ${resetStrength.hasUpper ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                            Chữ in hoa (A-Z)
                          </span>
                          <span className={`flex items-center gap-1.5 ${resetStrength.hasLower ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                            <i className={`fa-solid ${resetStrength.hasLower ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                            Chữ thường (a-z)
                          </span>
                          <span className={`flex items-center gap-1.5 ${resetStrength.hasNumber ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                            <i className={`fa-solid ${resetStrength.hasNumber ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                            Chữ số (0-9)
                          </span>
                          <span className={`flex items-center gap-1.5 ${resetStrength.hasSpecial ? 'text-emerald-600 font-semibold' : 'text-slate-400'} col-span-2 sm:col-span-1`}>
                            <i className={`fa-solid ${resetStrength.hasSpecial ? 'fa-circle-check text-emerald-500' : 'fa-circle-dot text-slate-300'} text-[10px]`}></i>
                            Ký tự đặc biệt (!@#...)
                          </span>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <i className="fa-solid fa-circle-notch fa-spin"></i>
                          <span>Đang mã hóa & cập nhật mật khẩu...</span>
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check text-xs"></i>
                          <span>Xác nhận đổi mật khẩu mới</span>
                        </>
                      )}
                    </button>

                    <div className="text-center pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => { setActiveTab('login'); setErrorMessage(''); setSuccessMessage(''); }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-blue transition cursor-pointer"
                      >
                        <i className="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Quay lại Đăng nhập</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Bảo mật & Chứng chỉ an toàn */}
            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-slate-500 text-[11px]">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-lock text-emerald-600 text-xs"></i>
                <span>Mã hóa SSL 256-bit & PCI-DSS bảo mật quốc tế</span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-brand-blue">
                <i className="fa-solid fa-shield-heart text-xs"></i>
                <span>An toàn thông tin 100%</span>
              </div>
            </div>

          </div>
        </section>

      </div>
    </div>
  );
}

