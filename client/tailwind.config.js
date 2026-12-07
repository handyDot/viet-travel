/** @type {import('tailwindcss').Config} */

// ---------------------------------------------------------------------------
// BambooTravel — Editorial design system
// Xanh tre (bamboo) làm màu chủ đạo, đất nung (terracotta) làm điểm nhấn,
// nền kem ấm và thang xám ấm thay cho slate lạnh.
// Các thang `slate`, `blue`, `indigo`, `rose`, `red` được ghi đè để toàn bộ
// component cũ tự chuyển sang bảng màu mới mà không phải sửa từng class.
// ---------------------------------------------------------------------------

const bamboo = {
  50: '#f2f6f2',
  100: '#e2ebe3',
  200: '#c5d7c8',
  300: '#9dbba3',
  400: '#71987a',
  500: '#527b5c',
  600: '#3f6449',
  700: '#2e5339',
  800: '#25412e',
  900: '#1f3627',
  950: '#111e16',
};

const terracotta = {
  50: '#fbf3ef',
  100: '#f6e3d9',
  200: '#edc4b1',
  300: '#e19d81',
  400: '#d47851',
  500: '#c65e34',
  600: '#b04a25',
  700: '#923b20',
  800: '#77321f',
  900: '#622b1d',
  950: '#35140c',
};

const lagoon = {
  50: '#eff5f4',
  100: '#d9e8e6',
  200: '#b5d2ce',
  300: '#87b4ae',
  400: '#5d958e',
  500: '#437a74',
  600: '#35625d',
  700: '#2d4f4c',
  800: '#273f3d',
  900: '#223534',
  950: '#111d1c',
};

const warm = {
  50: '#faf8f4',
  100: '#f3efe7',
  200: '#e7e0d4',
  300: '#d4cbbc',
  400: '#a99f8f',
  500: '#7e7566',
  600: '#5f574b',
  700: '#4a433a',
  800: '#322d27',
  900: '#221f1b',
  950: '#141210',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: warm,
        gray: warm,
        blue: bamboo,
        indigo: bamboo,
        rose: terracotta,
        sky: lagoon,
        cyan: lagoon,
        red: terracotta,
        bamboo,
        terracotta,
        cream: '#f6f2ea',
        brand: {
          primary: bamboo[700],
          primaryDark: bamboo[900],
          accent: terracotta[600],
          accentDark: terracotta[700],
          ink: '#16201a',
          yellow: '#d9a441',
          gold: '#c8963e',
          lightBg: '#f6f2ea',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Georgia', '"Times New Roman"', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        xl: '0.625rem',
        '2xl': '0.875rem',
        '3xl': '1.25rem',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(34, 31, 27, 0.05)',
        sm: '0 1px 3px rgba(34, 31, 27, 0.06), 0 1px 2px rgba(34, 31, 27, 0.04)',
        DEFAULT: '0 2px 6px rgba(34, 31, 27, 0.06), 0 1px 2px rgba(34, 31, 27, 0.04)',
        md: '0 6px 16px -4px rgba(34, 31, 27, 0.10), 0 2px 4px rgba(34, 31, 27, 0.04)',
        lg: '0 14px 32px -10px rgba(34, 31, 27, 0.16), 0 4px 8px rgba(34, 31, 27, 0.04)',
        xl: '0 24px 48px -16px rgba(34, 31, 27, 0.22)',
        '2xl': '0 36px 72px -24px rgba(34, 31, 27, 0.30)',
      },
      letterSpacing: {
        eyebrow: '0.18em',
      },
    },
  },
  plugins: [],
};
