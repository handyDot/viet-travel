import React, { useState, useRef, useEffect } from "react";
import { Upload, Link2, Image as ImageIcon, X } from "lucide-react";

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i;

/**
 * Compresses large uploaded images via Canvas into a crisp JPEG Data URL
 * so payloads stay lightweight across API Gateway & MongoDB.
 */
export function readAndCompressImage(file, maxWidth = 1400, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const isImageMime = file && file.type && file.type.startsWith("image/");
    const isImageExt = file && file.name && IMAGE_EXT_REGEX.test(file.name);
    if (!file || (!isImageMime && !isImageExt)) {
      reject(new Error("Vui lòng chọn đúng định dạng tệp ảnh (PNG, JPG, WebP)."));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error("Dung lượng ảnh tối đa là 10 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh từ thiết bị."));
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl !== "string") {
        reject(new Error("Dữ liệu ảnh không hợp lệ."));
        return;
      }

      // Giữ nguyên SVG hoặc ảnh nhỏ dưới 250 KB
      if (file.type === "image/svg+xml" || file.size <= 250 * 1024) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.round(img.width * scale);
        const targetH = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL("image/jpeg", quality);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function ImageSourceInput({
  label = "Hình ảnh đại diện",
  value = "",
  onChange,
  presets = [],
  placeholder = "https://images.unsplash.com/...",
}) {
  const [mode, setMode] = useState(() =>
    value && value.startsWith("data:image/") ? "file" : "url",
  );
  const [uploadError, setUploadError] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setPreviewFailed(false);
    if (!value) return;
    if (value.startsWith("data:image/")) {
      setMode("file");
    } else if (/^(https?:\/\/|\/)/i.test(value.trim())) {
      setMode("url");
    }
  }, [value]);

  const handleFileSelected = async (file) => {
    if (!file) return;
    setUploadError("");
    setIsProcessing(true);
    try {
      const resultUrl = await readAndCompressImage(file);
      onChange(resultUrl);
    } catch (err) {
      setUploadError(err.message || "Tải ảnh thất bại.");
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block font-bold text-slate-700">{label}</label>
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              mode === "url"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Nhập đường dẫn ảnh</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("file")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              mode === "file"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Tải tệp từ máy</span>
          </button>
        </div>
      </div>

      {mode === "url" ? (
        <input
          type="text"
          value={value.startsWith("data:image/") ? "" : value}
          onChange={(e) => {
            setUploadError("");
            onChange(e.target.value);
          }}
          onBlur={(e) => {
            const trimmed = e.target.value.trim();
            if (trimmed !== e.target.value) onChange(trimmed);
          }}
          placeholder={placeholder}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-bamboo-700 focus:ring-2 focus:ring-bamboo-700/20 bg-slate-50 text-slate-800 font-mono text-xs"
        />
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer?.files?.[0];
            if (dropped) handleFileSelected(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition ${
            isDragging
              ? "border-rose-500 bg-rose-50/70"
              : "border-slate-300 hover:border-rose-400 bg-slate-50/70"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
            className="hidden"
          />
          <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-2">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800">
            {isProcessing
              ? "Đang xử lý và tối ưu dung lượng ảnh..."
              : "Bấm để chọn ảnh hoặc kéo thả tệp vào đây"}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Hỗ trợ PNG, JPG, WebP (tự động tối ưu kích thước dưới 1400px)
          </p>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-xs font-semibold text-rose-600">
          {uploadError}
        </p>
      )}

      {/* Xem trước ảnh hiện tại */}
      {value ? (
        <div className="space-y-1.5">
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-40">
            {!previewFailed ? (
              <img
                src={value}
                alt="Ảnh xem trước"
                onLoad={() => setPreviewFailed(false)}
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-rose-600 text-xs gap-1 px-4 text-center">
                <ImageIcon className="w-5 h-5" />
                <span>Không tải được ảnh từ đường dẫn này.</span>
              </div>
            )}
            <div className="absolute top-2 right-2 flex items-center gap-1.5">
              <span className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-semibold backdrop-blur-xs">
                {value.startsWith("data:image/") ? "Ảnh tải lên từ máy" : "Ảnh từ đường dẫn"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setUploadError("");
                  setPreviewFailed(false);
                  onChange("");
                }}
                title="Xóa ảnh này"
                className="w-7 h-7 rounded-full bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 h-28 flex flex-col items-center justify-center text-slate-400 text-xs gap-1">
          <ImageIcon className="w-5 h-5" />
          <span>Chưa có ảnh được chọn</span>
        </div>
      )}

      {/* Chọn nhanh ảnh thắng cảnh Việt Nam */}
      {presets.length > 0 && (
        <div>
          <span className="text-[11px] text-slate-400 font-bold uppercase block mb-1.5">
            Hoặc chọn nhanh ảnh thắng cảnh Việt Nam:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((img) => (
              <button
                key={img.url}
                type="button"
                onClick={() => {
                  setUploadError("");
                  onChange(img.url);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  value === img.url
                    ? "bg-rose-600 text-white font-semibold"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                {img.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
