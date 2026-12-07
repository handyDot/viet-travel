// ==============================================================================
// VIETNAM LOCATIONS DATA SERVICE (CHUẨN HÓA 34 TỈNH THÀNH SÁP NHẬP)
// Sử dụng bộ dữ liệu mới: province.json & ward.json
// Tự động chuẩn hóa 'Thành phố' -> 'TP', loại bỏ 'Xã' trước Đặc khu, và sort() tiếng Việt
// Tái sử dụng đồng bộ cho Auth (Đăng ký/Đăng nhập) và Profile (Hồ sơ người dùng)
// ==============================================================================

import provincesData from "./province.json";
import wardsData from "./ward.json";

// Gom nhóm toàn bộ danh sách phường/xã theo parent_code (mã tỉnh thành)
const allWards = Object.values(wardsData);
const wardsByProvCode = {};

for (const w of allWards) {
  const pCode = String(w.parent_code || "");
  if (!wardsByProvCode[pCode]) {
    wardsByProvCode[pCode] = [];
  }
  wardsByProvCode[pCode].push(w);
}

// Chuẩn hóa và xây dựng danh mục 34 tỉnh thành với phường/xã đã sort() tiếng Việt
export const VIETNAM_LOCATIONS = Object.values(provincesData)
  .sort((a, b) => Number(a.code) - Number(b.code))
  .map((prov) => {
    const isCity = prov.type === "thanh-pho";
    // Tên chuẩn hóa: "TP Hồ Chí Minh", "TP Hà Nội", "Tỉnh An Giang",...
    const normalizedFullName = isCity ? `TP ${prov.name}` : prov.name_with_type;
    const shortName = prov.name;

    // Lấy và sort() danh sách phường/xã của tỉnh theo bảng chữ cái tiếng Việt
    const rawWards = wardsByProvCode[prov.code] || [];
    const sortedWards = rawWards
      .map((w) => {
        // Loại bỏ tiền tố thừa "Xã " trước "Đặc khu" nếu có
        const cleanNameWithType = String(w.name_with_type || "").replace(
          /^Xã\s+(Đặc\s+khu|Đặc\s+Khu)/i,
          "$1"
        );
        const cleanType = cleanNameWithType.toLowerCase().includes("đặc khu")
          ? "dac-khu"
          : w.type;
        return {
          code: w.code,
          name: w.name,
          name_with_type: cleanNameWithType,
          type: cleanType,
          slug: w.slug,
          path: w.path,
          path_with_type: String(w.path_with_type || "").replace(
            /^Xã\s+(Đặc\s+khu|Đặc\s+Khu)/i,
            "$1"
          ),
          maphuongxa: w.code,
          tenphuongxa: cleanNameWithType,
        };
      })
      .sort((a, b) => a.name_with_type.localeCompare(b.name_with_type, "vi"));

    return {
      code: prov.code,
      matinhTMS: prov.code,
      name: prov.name,
      slug: prov.slug,
      type: prov.type,
      tentinhmoi: normalizedFullName,
      name_with_type: prov.name_with_type,
      tenngan: shortName,
      phuongxa: sortedWards,
      wards: sortedWards,
      districts: sortedWards.map((w) => w.name_with_type),
    };
  });

// Danh sách 34 Tỉnh / Thành phố chuẩn hóa (đầy đủ tiền tố TP / Tỉnh)
export const PROVINCES = VIETNAM_LOCATIONS.map((p) => p.tentinhmoi);

// Danh sách tên ngắn gọn (Hà Nội, An Giang, Hồ Chí Minh, v.v.)
export const PROVINCES_SHORT = VIETNAM_LOCATIONS.map((p) => p.tenngan);

// Danh sách options đầy đủ cho thẻ <select>
export const PROVINCE_OPTIONS = VIETNAM_LOCATIONS.map((p) => ({
  value: p.tentinhmoi,
  label: p.tentinhmoi,
  shortName: p.tenngan,
  code: p.code,
}));

/**
 * Tra cứu thông tin Tỉnh / Thành phố theo tên hoặc mã code
 * Chấp nhận: 'An Giang', 'Tỉnh An Giang', 'TP Hồ Chí Minh', 'Hồ Chí Minh', 'Thành phố Hồ Chí Minh', '17', '11'
 * @param {string} query
 * @returns {object|null}
 */
export function findProvince(query) {
  if (!query) return null;
  const q = String(query).trim().toLowerCase();
  const cleanQ = q.replace(/^(tỉnh|thành phố|tp)\s+/i, "").trim();

  return (
    VIETNAM_LOCATIONS.find((p) => {
      const full = p.tentinhmoi.toLowerCase();
      const orig = p.name_with_type.toLowerCase();
      const short = p.tenngan.toLowerCase();
      return (
        full === q ||
        orig === q ||
        short === q ||
        short === cleanQ ||
        p.code === q ||
        p.slug === q ||
        full.includes(q) ||
        orig.includes(q) ||
        q.includes(short)
      );
    }) || null
  );
}

/**
 * Lấy danh sách Quận / Huyện / Phường / Xã thuộc Tỉnh / Thành phố đã được sort()
 * @param {string} provinceQuery Tên hoặc mã tỉnh thành
 * @param {object} [options] { sortBy: 'name' | 'type' }
 * @returns {string[]} Mảng tên các đơn vị hành chính trực thuộc
 */
export function getDistricts(provinceQuery, options = {}) {
  if (!provinceQuery) return [];
  const prov = findProvince(provinceQuery);
  if (!prov || !Array.isArray(prov.districts)) return [];

  if (options && options.sortBy === "core") {
    return [...prov.wards]
      .sort((a, b) => a.name.localeCompare(b.name, "vi"))
      .map((w) => w.name_with_type);
  }

  return prov.districts;
}

/**
 * Alias cho getDistricts để hỗ trợ gọi theo cấp phường / xã
 */
export function getWards(provinceQuery, options = {}) {
  return getDistricts(provinceQuery, options);
}

/**
 * Lấy danh sách phường xã chi tiết kèm mã hành chính
 * @param {string} provinceQuery
 * @returns {Array<{code: string, name: string, name_with_type: string, type: string}>}
 */
export function getWardsDetail(provinceQuery) {
  if (!provinceQuery) return [];
  const prov = findProvince(provinceQuery);
  if (!prov || !Array.isArray(prov.wards)) return [];
  return prov.wards;
}

/**
 * Lấy danh sách tổng hợp 34 tỉnh thành gọn nhẹ cho UI
 */
export function getProvinces() {
  return VIETNAM_LOCATIONS.map((p) => ({
    code: p.code,
    fullName: p.tentinhmoi,
    nameWithType: p.name_with_type,
    shortName: p.tenngan,
    type: p.type,
    totalWards: p.wards.length,
  }));
}

/**
 * Ghép chuỗi địa chỉ chuẩn: 'Quận/Huyện, Tỉnh/Thành'
 */
export function formatAddress(district, province) {
  if (district && province) return `${district}, ${province}`;
  return district || province || "";
}

/**
 * Bóc tách chuỗi địa chỉ thành { province, district }
 */
export function parseAddress(fullAddress) {
  if (!fullAddress) return { province: "", district: "" };
  const parts = String(fullAddress)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const provCandidate = parts[parts.length - 1];
    const found = findProvince(provCandidate);
    if (found) {
      return {
        province: found.tentinhmoi,
        district: parts.slice(0, parts.length - 1).join(", "),
      };
    }
  }

  const found = findProvince(fullAddress);
  if (found) {
    return { province: found.tentinhmoi, district: "" };
  }

  return { province: fullAddress, district: "" };
}

export default {
  VIETNAM_LOCATIONS,
  PROVINCES,
  PROVINCES_SHORT,
  PROVINCE_OPTIONS,
  findProvince,
  getDistricts,
  getWards,
  getWardsDetail,
  getProvinces,
  formatAddress,
  parseAddress,
};
