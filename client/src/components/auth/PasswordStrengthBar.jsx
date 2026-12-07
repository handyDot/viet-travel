import React from "react";

/**
 * Đánh giá độ mạnh của mật khẩu theo 5 tiêu chí:
 * 1. Độ dài >= 6 ký tự
 * 2. Chữ in hoa (A-Z)
 * 3. Chữ thường (a-z)
 * 4. Chữ số (0-9)
 * 5. Ký tự đặc biệt (!@#$%^&*...)
 *
 * Quy đổi về thang điểm từ 0 đến 4:
 * • 0 - 1 điểm: Thanh màu Đỏ đậm - width: 25%
 * • 2 điểm:     Thanh màu Cam - width: 50%
 * • 3 điểm:     Thanh màu Vàng tươi - width: 75%
 * • 4 điểm:     Thanh màu Xanh lá đậm - width: 100%
 */
export const calcPasswordStrength = (password) => {
  const pwd = password || "";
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
      width: "0%",
      bgColor: "bg-slate-300",
    };
  }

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
    score = 1;
  } else {
    if (criteriaCount <= 2) score = 1;
    else if (criteriaCount === 3) score = 2;
    else score = 3;
  }

  let width = "25%";
  let bgColor = "bg-red-600";

  if (score === 2) {
    width = "50%";
    bgColor = "bg-orange-500";
  } else if (score === 3) {
    width = "75%";
    bgColor = "bg-yellow-400";
  } else if (score === 4) {
    width = "100%";
    bgColor = "bg-green-600";
  }

  return {
    length,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    allValid,
    score,
    width,
    bgColor,
  };
};

/**
 * Component thanh dự báo độ mạnh mật khẩu tự động đổi màu và độ rộng khi gõ
 */
export const PasswordStrengthBar = ({ password, strength }) => {
  if (!password || password.length === 0) return null;
  const s = strength || calcPasswordStrength(password);

  return (
    <div className="py-1.5 animate-in fade-in duration-200">
      <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${s.bgColor}`}
          style={{ width: s.width }}
        />
      </div>
    </div>
  );
};

export const getPasswordValidationError = (strength, label = "Mật khẩu") => {
  if (!strength || strength.allValid) return null;
  if (!strength.length) return `${label} phải có độ dài tối thiểu 6 ký tự.`;
  if (!strength.hasUpper) return `${label} phải chứa ít nhất 1 chữ cái in hoa (A-Z).`;
  if (!strength.hasLower) return `${label} phải chứa ít nhất 1 chữ cái thường (a-z).`;
  if (!strength.hasNumber) return `${label} phải chứa ít nhất 1 chữ số (0-9).`;
  if (!strength.hasSpecial) {
    return `${label} phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*...).`;
  }
  return null;
};

export default PasswordStrengthBar;
