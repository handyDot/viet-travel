export function normalizeSearchText(str = "") {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/** Trả về ngày YYYY-MM-DD theo múi giờ máy khách cộng thêm daysAhead ngày. */
export function getOffsetIsoDate(daysAhead = 0) {
  const d = new Date();
  d.setDate(d.getDate() + Number(daysAhead || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysToIsoDate(isoStr, days = 1) {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) {
    return getOffsetIsoDate(days);
  }
  const [y, m, d] = isoStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + Number(days || 0));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

/**
 * Lấy danh sách điểm khởi hành, điểm đến & loại combo thật từ /combos/options.
 * Tự động fallback sang /combos nếu container catalog-service chưa rebuild route mới.
 */
export async function fetchComboOptionsWithFallback() {
  try {
    const res = await fetch("/api/v1/catalog/combos/options");
    if (res.ok) {
      const json = await res.json();
      if (
        json?.success &&
        Array.isArray(json.destinations) &&
        json.destinations.length > 0 &&
        Array.isArray(json.departures)
      ) {
        return json;
      }
    }
  } catch {
    // fallback bên dưới
  }

  try {
    const res = await fetch("/api/v1/catalog/combos");
    if (!res.ok) return { success: false, departures: [], destinations: [], comboTypes: [] };
    const json = await res.json();
    const activeCombos = (Array.isArray(json?.data) ? json.data : []).filter(
      (c) =>
        c?.isActive !== false &&
        c?.vehicle !== "Xe" &&
        !/^xe\s*\+/i.test(String(c?.comboType || "")),
    );

    const depMap = new Map();
    const destMap = new Map();
    const typeSet = new Set();

    activeCombos.forEach((c) => {
      const depName = (c.departure || "").trim();
      if (depName) {
        const key = normalizeSearchText(depName);
        const cur = depMap.get(key) || {
          id: key,
          name: depName,
          desc: `${depName} · ${c.originAirport || "Sân bay"}`,
          count: 0,
        };
        cur.count += 1;
        depMap.set(key, cur);
      }

      const destName = (c.destination || c.location || "").trim();
      if (destName) {
        const key = normalizeSearchText(destName);
        const cur = destMap.get(key) || {
          name: destName,
          desc: c.hotel || c.title || destName,
          image: c.image || "",
          count: 0,
        };
        cur.count += 1;
        destMap.set(key, cur);
      }

      if (c.comboType) typeSet.add(c.comboType);
    });

    return {
      success: true,
      departures: Array.from(depMap.values()).sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
      ),
      destinations: Array.from(destMap.values()).sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
      ),
      comboTypes: Array.from(typeSet),
    };
  } catch {
    return { success: false, departures: [], destinations: [], comboTypes: [] };
  }
}

/**
 * Lấy danh sách điểm đến & tùy chọn khách sạn thật từ /hotels/options.
 * Tự động fallback sang /hotels nếu container catalog-service chưa rebuild route mới.
 */
export async function fetchHotelOptionsWithFallback() {
  try {
    const res = await fetch("/api/v1/catalog/hotels/options");
    if (res.ok) {
      const json = await res.json();
      if (
        json?.success &&
        Array.isArray(json.destinations) &&
        json.destinations.length > 0
      ) {
        return json;
      }
    }
  } catch {
    // fallback bên dưới
  }

  try {
    const res = await fetch("/api/v1/catalog/hotels");
    if (!res.ok) return { success: false, destinations: [], defaultDestination: "" };
    const json = await res.json();
    const activeHotels = (Array.isArray(json?.data) ? json.data : []).filter(
      (h) => h?.isActive !== false,
    );

    const destMap = new Map();
    const amenitySet = new Set();

    activeHotels.forEach((h) => {
      const cityName = (h.city || h.destination || "").trim();
      if (cityName) {
        const key = normalizeSearchText(cityName);
        const price = Number(h.pricePerNight) || 0;
        const cur = destMap.get(key) || {
          name: cityName,
          province: h.shortAddress || h.destination || cityName,
          count: 0,
          minPrice: price > 0 ? price : Infinity,
          image: h.image || (Array.isArray(h.images) && h.images[0]) || "",
        };
        cur.count += 1;
        if (price > 0 && price < cur.minPrice) cur.minPrice = price;
        destMap.set(key, cur);
      }
      if (Array.isArray(h.amenities)) {
        h.amenities.forEach((a) => {
          if (a) amenitySet.add(a);
        });
      }
    });

    const destinations = Array.from(destMap.values())
      .map((d) => ({
        ...d,
        minPrice: Number.isFinite(d.minPrice) ? d.minPrice : 0,
        tag: `${d.count} chỗ ở`,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"));

    return {
      success: true,
      totalActiveHotels: activeHotels.length,
      defaultDestination: destinations[0]?.name || "",
      destinations,
      amenities: Array.from(amenitySet),
    };
  } catch {
    return { success: false, destinations: [], defaultDestination: "" };
  }
}

export const DEFAULT_VN_REGIONS = [
  "Miền Bắc",
  "Miền Trung",
  "Miền Đông Nam Bộ",
  "Miền Tây Nam Bộ",
  "Tây Nguyên",
  "Biển Đảo",
];

/**
 * Hợp nhất danh sách vùng miền chuẩn với các vùng mới từ dữ liệu tour (khử trùng lặp không phân biệt hoa/dấu).
 */
export function mergeTourRegions(tours = [], baseRegions = DEFAULT_VN_REGIONS) {
  const seen = new Set();
  const result = [];
  const addRegion = (raw) => {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return;
    const key = normalizeSearchText(trimmed);
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push(trimmed);
  };
  baseRegions.forEach(addRegion);
  (Array.isArray(tours) ? tours : []).forEach((t) => addRegion(t?.region));
  return result;
}
