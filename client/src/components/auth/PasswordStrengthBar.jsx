import React from 'react';

/**
 * Đánh giá độ mạnh của mật khẩu theo 5 tiêu chí:
 * 1. Độ dài >= 6 ký tự
 * 2. Chữ in hoa (A-Z)
 * 3. Chữ thường (a-z)
 * 4. Chữ số (0-9)
 * 5. Ký tự đặc biệt (!@#$%^&*...)
 *
 * Quy đổi về thang điểm từ 0 đến 4:
 * • 0 - 1 điểm: Thanh màu Đỏ (Quá yếu) - width: 25%
 * • 2 điểm:     Thanh màu Cam (Trung bình) - width: 50%
 * • 3 điểm:     Thanh màu Vàng (Khá) - width: 75%
 * • 4 điểm:     Thanh màu Xanh lá (Mạnh - Đạt chuẩn) - width: 100%
 */
export const calcPasswordStrength = (password) => {
  const pwd = password || '';
  const length = pwd.length >= 6;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
  const allValid = length && hasUpper && hasLower && hasNumber && hasSpecial;

  if (pwd.length === 0) {
    return {
      length: false,
      hasUpper: false,
      hasLower: false,
      hasNumber: false,
      hasSpecial: false,
      allValid: false,
      score: 0,
      label: '',
      width: '0%',
      bgColor: 'bg-slate-200',
      textColor: 'text-slate-400',
    };
  }

  // Đếm số tiêu chí thỏa mãn
  let criteriaCount = 0;
  if (length) criteriaCount++;
  if (hasUpper) criteriaCount++;
  if (hasLower) criteriaCount++;
  if (hasNumber) criteriaCount++;
  if (hasSpecial) criteriaCount++;

  let score = 1;
  if (allValid) {
    score = 4;
  } else if (!length) {
    // Chưa đủ độ dài tối thiểu 6 ký tự -> Quá yếu
    score = 1;
  } else {
    // Độ dài >= 6 ký tự, dựa vào số tiêu chí đạt được:
    // criteriaCount = 2 (độ dài + 1 loại ký tự): 1 điểm (Quá yếu)
    // criteriaCount = 3: 2 điểm (Trung bình)
    // criteriaCount = 4: 3 điểm (Khá)
    if (criteriaCount <= 2) score = 1;
    else if (criteriaCount === 3) score = 2;
    else score = 3;
  }

  let label = 'Quá yếu';
  let width = '25%';
  let bgColor = 'bg-red-500';
  let textColor = 'text-red-500';

  if (score === 2) {
    label = 'Trung bình';
    width = '50%';
    bgColor = 'bg-orange-500';
    textColor = 'text-orange-500';
  } else if (score === 3) {
    label = 'Khá';
    width = '75%';
    bgColor = 'bg-amber-400';
    textColor = 'text-amber-500';
  } else if (score === 4) {
    label = 'Mạnh - Đạt chuẩn';
    width = '100%';
    bgColor = 'bg-emerald-500';
    textColor = 'text-emerald-600';
  }

  return {
    length,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    allValid,
    score,
    label,
    width,
    bgColor,
    textColor,
  };
};

/**
 * Component thanh dự báo độ mạnh mật khẩu tự động đổi màu và độ rộng khi gõ
 */
export const PasswordStrengthBar = ({ password, strength }) => {
  if (!password || password.length === 0) return null;
  const s = strength || calcPasswordStrength(password);

  return (
    <div className="space-y-1 py-0.5 animate-in fade-in duration-200">
      {/* Tiêu đề & Nhãn trạng thái */}
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-600 font-medium flex items-center gap-1.5">
          <i className="fa-solid fa-shield-halved text-brand-blue text-[10px]"></i>
          Độ mạnh mật khẩu:
        </span>
        <span className={`font-bold text-[11px] ${s.textColor} flex items-center gap-1`}>
          {s.score === 4 && <i className="fa-solid fa-circle-check text-emerald-500 text-[11px]"></i>}
          {s.label}
        </span>
      </div>

      {/* Thanh ngang tự đổi màu & độ rộng theo số điểm */}
      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${s.bgColor}`}
          style={{ width: s.width }}
        ></div>
      </div>

      {/* Gợi ý nếu chưa đạt chuẩn */}
      {s.score < 4 ? (
        <p className="text-[10.5px] text-slate-400 italic leading-none">
          Tối thiểu 6 ký tự gồm chữ hoa (A-Z), thường (a-z), số (0-9) và ký tự đặc biệt (!@#...).
        </p>
      ) : (
        <p className="text-[10.5px] text-emerald-600 font-medium leading-none">
          ✓ Mật khẩu an toàn, đạt chuẩn mã hóa Bcrypt.
        </p>
      )}
    </div>
  );
};

export default PasswordStrengthBar;

