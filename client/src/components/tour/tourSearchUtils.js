const MARKETING_PREFIXES = [
  "dao ngoc",
  "thanh pho mong mo",
  "thanh pho ngan hoa",
  "pho co",
];

const ADMIN_PREFIXES = ["thanh pho ", "tinh ", "tp. ", "tp "];

const VIETNAM_PROVINCE_ALIASES = {
  "ha noi": ["ha noi", "ba vi", "chua huong", "duong lam"],
  "tp ho chi minh": ["tp ho chi minh", "ho chi minh", "sai gon", "cu chi", "can gio"],
  "ho chi minh": ["ho chi minh", "tp ho chi minh", "sai gon", "cu chi", "can gio"],
  "sai gon": ["sai gon", "ho chi minh", "tp ho chi minh"],
  "hai phong": ["hai phong", "cat ba", "do son", "lan ha"],
  "da nang": ["da nang", "ba na", "cau vang", "my khe", "son tra", "ngu hanh son"],
  "can tho": ["can tho", "cai rang", "ninh kieu", "mien tay"],
  "ha giang": ["ha giang", "dong van", "meo vac", "lung cu", "nho que", "ma pi leng"],
  "cao bang": ["cao bang", "ban gioc", "pac bo", "nguom ngao"],
  "bac kan": ["bac kan", "ho ba be", "ba be"],
  "tuyen quang": ["tuyen quang", "na hang", "tan trao"],
  "lao cai": ["lao cai", "sa pa", "sapa", "fansipan", "bac ha", "o quy ho"],
  "dien bien": ["dien bien", "dien bien phu", "pa khoang"],
  "lai chau": ["lai chau", "sin ho"],
  "son la": ["son la", "moc chau", "ta xua"],
  "yen bai": ["yen bai", "mu cang chai", "thac ba"],
  "hoa binh": ["hoa binh", "mai chau", "thung nai"],
  "thai nguyen": ["thai nguyen", "ho nui coc"],
  "lang son": ["lang son", "mau son"],
  "quang ninh": ["quang ninh", "ha long", "vinh ha long", "tuan chau", "bai chay", "yen tu", "co to", "van don"],
  "bac giang": ["bac giang", "tay yen tu"],
  "phu tho": ["phu tho", "den hung", "thanh thuy"],
  "vinh phuc": ["vinh phuc", "tam dao", "tay thien"],
  "bac ninh": ["bac ninh", "chua dau", "den do"],
  "hai duong": ["hai duong", "con son", "kiep bac"],
  "hung yen": ["hung yen", "pho hien"],
  "thai binh": ["thai binh", "chua keo"],
  "ha nam": ["ha nam", "tam chuc"],
  "nam dinh": ["nam dinh", "thinh long", "den tran"],
  "ninh binh": ["ninh binh", "trang an", "tam coc", "hoa lu", "bai dinh", "hang mua", "cuc phuong"],
  "thanh hoa": ["thanh hoa", "pu luong", "sam son", "lam kinh"],
  "nghe an": ["nghe an", "vinh", "cua lo", "lang sen", "kim lien"],
  "ha tinh": ["ha tinh", "thien cam", "huong tich"],
  "quang binh": ["quang binh", "phong nha", "ke bang", "dong hoi", "nhat le", "son doong"],
  "quang tri": ["quang tri", "con co", "khe sanh", "cua tung"],
  "thua thien hue": ["thua thien hue", "hue", "lang co", "bach ma"],
  hue: ["hue", "thua thien hue", "lang co", "bach ma"],
  "quang nam": ["quang nam", "hoi an", "pho co hoi an", "cu lao cham", "my son", "tam ky"],
  "quang ngai": ["quang ngai", "ly son", "my khe quang ngai"],
  "binh dinh": ["binh dinh", "quy nhon", "ky co", "eo gio", "phu cat"],
  "phu yen": ["phu yen", "tuy hoa", "ghenh da dia", "bai xep"],
  "khanh hoa": ["khanh hoa", "nha trang", "cam ranh", "hon tre", "doc let"],
  "ninh thuan": ["ninh thuan", "phan rang", "vinh hy", "hang rai"],
  "binh thuan": ["binh thuan", "phan thiet", "mui ne", "phu quy"],
  "kon tum": ["kon tum", "mang den", "bo y"],
  "gia lai": ["gia lai", "pleiku", "bien ho"],
  "dak lak": ["dak lak", "buon ma thuot", "ho lak", "tay nguyen"],
  "dak nong": ["dak nong", "ta dung"],
  "lam dong": ["lam dong", "da lat", "dalat", "ho tuyen lam", "cau dat", "langbiang", "bao loc"],
  "binh phuoc": ["binh phuoc", "bu gia map"],
  "tay ninh": ["tay ninh", "nui ba den"],
  "binh duong": ["binh duong", "dai nam"],
  "dong nai": ["dong nai", "nam cat tien", "tri an"],
  "ba ria vung tau": ["ba ria", "vung tau", "con dao", "ho tram", "long hai"],
  "vung tau": ["vung tau", "ba ria", "con dao", "ho tram"],
  "long an": ["long an", "tan lap", "mien tay"],
  "tien giang": ["tien giang", "my tho", "cai be", "mien tay"],
  "ben tre": ["ben tre", "con phung", "mien tay"],
  "tra vinh": ["tra vinh", "ao ba om", "mien tay"],
  "vinh long": ["vinh long", "cu lao an binh", "mien tay"],
  "dong thap": ["dong thap", "sa dec", "tram chim", "mien tay"],
  "an giang": ["an giang", "chau doc", "tra su", "nui cam", "mien tay"],
  "kien giang": ["kien giang", "phu quoc", "hon thom", "ha tien", "rach gia", "nam du"],
  "hau giang": ["hau giang", "lung ngoc hoang", "mien tay"],
  "soc trang": ["soc trang", "chua doi", "mien tay"],
  "bac lieu": ["bac lieu", "tac say", "mien tay"],
  "ca mau": ["ca mau", "dat mui", "nam can", "mien tay"],
};

function stripAdminPrefix(normStr) {
  let clean = normStr.replace(/\./g, " ").replace(/\s+/g, " ").trim();
  for (const prefix of ADMIN_PREFIXES) {
    if (clean.startsWith(prefix) && clean.length > prefix.length) {
      clean = clean.slice(prefix.length).trim();
    }
  }
  return clean;
}

export function normalizeViText(str = "") {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function extractDestinationTokens(rawDest, partialProvinceMatch = false) {
  const full = normalizeViText(rawDest || "");
  if (!full) return [];

  const tokens = new Set([full]);
  const cleanFull = stripAdminPrefix(full);
  if (cleanFull) tokens.add(cleanFull);

  const exactAliases =
    VIETNAM_PROVINCE_ALIASES[cleanFull] || VIETNAM_PROVINCE_ALIASES[full];
  if (exactAliases) {
    exactAliases.forEach((alias) => tokens.add(alias));
  } else if (partialProvinceMatch && cleanFull.length >= 3) {
    Object.entries(VIETNAM_PROVINCE_ALIASES).forEach(([prov, aliases]) => {
      if (prov.includes(cleanFull)) {
        aliases.forEach((alias) => tokens.add(alias));
      }
    });
  }

  full
    .split(/[-–—,/|]+/)
    .map((part) => stripAdminPrefix(part.trim()))
    .filter((part) => part.length >= 3)
    .forEach((part) => {
      tokens.add(part);
      const partAliases = VIETNAM_PROVINCE_ALIASES[part];
      if (partAliases) {
        partAliases.forEach((alias) => tokens.add(alias));
      }
      for (const prefix of MARKETING_PREFIXES) {
        if (part.startsWith(`${prefix} `) && part.length - prefix.length - 1 >= 4) {
          tokens.add(part.slice(prefix.length + 1).trim());
        }
      }
    });

  for (const prefix of MARKETING_PREFIXES) {
    if (full.startsWith(`${prefix} `) && full.length - prefix.length - 1 >= 4) {
      tokens.add(full.slice(prefix.length + 1).trim());
    }
  }

  return Array.from(tokens).filter(Boolean);
}

export function matchesTourDestination(tour, destFilter, partialProvinceMatch = false) {
  const tokens = extractDestinationTokens(destFilter, partialProvinceMatch);
  if (tokens.length === 0) return true;
  const haystack = normalizeViText(
    [
      tour?.title,
      tour?.code,
      tour?.destination,
      tour?.location,
      tour?.province,
      tour?.region,
      tour?.category,
      ...(Array.isArray(tour?.highlights) ? tour.highlights : []),
    ]
      .filter(Boolean)
      .join(" "),
  );
  return tokens.some((tok) => haystack.includes(tok));
}

const DEFAULT_DEST_THUMB =
  "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=400&q=80";

/**
 * Lấy danh sách điểm khởi hành, điểm đến, điểm tham quan & ngày khởi hành thực tế từ /tours/options.
 * Tự động fallback sang /tours + /destinations nếu container catalog-service chưa rebuild route mới.
 */
export async function fetchTourOptionsWithFallback() {
  try {
    const res = await fetch("/api/v1/catalog/tours/options");
    if (res.ok) {
      const json = await res.json();
      if (
        json?.success &&
        Array.isArray(json.departures) &&
        json.departures.length > 0 &&
        Array.isArray(json.tours) &&
        json.destinations?.[0]?.image
      ) {
        return json;
      }
    }
  } catch {
    // fallback bên dưới
  }

  const [toursRes, destsRes] = await Promise.allSettled([
    fetch("/api/v1/catalog/tours"),
    fetch("/api/v1/catalog/destinations"),
  ]);

  let tourRecords = [];
  if (toursRes.status === "fulfilled" && toursRes.value.ok) {
    try {
      const tJson = await toursRes.value.json();
      if (Array.isArray(tJson?.data)) tourRecords = tJson.data;
    } catch {
      tourRecords = [];
    }
  }

  let destRecords = [];
  if (destsRes.status === "fulfilled" && destsRes.value.ok) {
    try {
      const dJson = await destsRes.value.json();
      if (Array.isArray(dJson?.data)) destRecords = dJson.data;
    } catch {
      destRecords = [];
    }
  }

  const activeTours = tourRecords.filter((t) => t?.isActive !== false);
  const depMap = new Map();
  const destMap = new Map();
  const attractionMap = new Map();
  const dateSet = new Set();

  activeTours.forEach((t) => {
    const depName = (t.departure || "").trim();
    if (depName) {
      const cur = depMap.get(depName) || { name: depName, count: 0 };
      cur.count += 1;
      depMap.set(depName, cur);
    }

    const destLabel = (t.location || t.destination || "").trim();
    const matchedMeta = destRecords.find((d) =>
      matchesTourDestination(t, d?.name),
    );
    if (destLabel) {
      const key = normalizeViText(destLabel);
      const cur = destMap.get(key) || {
        name: destLabel,
        province: matchedMeta?.province || t.destination || destLabel,
        region: t.region || matchedMeta?.region || "Việt Nam",
        image: t.image || matchedMeta?.imageUrl || DEFAULT_DEST_THUMB,
        count: 0,
      };
      if (!cur.image) {
        cur.image = t.image || matchedMeta?.imageUrl || DEFAULT_DEST_THUMB;
      }
      cur.count += 1;
      destMap.set(key, cur);
    }

    if (t.destination) {
      const locKey = normalizeViText(t.location || "");
      const provKey = normalizeViText(matchedMeta?.province || "");
      String(t.destination)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((part, idx) => {
          const pKey = normalizeViText(part);
          if (!pKey || pKey === locKey || (idx === 0 && provKey && provKey.includes(pKey))) {
            return;
          }
          if (!attractionMap.has(pKey)) {
            attractionMap.set(pKey, { name: part, count: 0 });
          }
          attractionMap.get(pKey).count += 1;
        });
    }

    if (Array.isArray(t.departureDates)) {
      t.departureDates.forEach((d) => {
        if (d) dateSet.add(d);
      });
    }
  });

  const departures = Array.from(depMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
  );

  let destinations = Array.from(destMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
  );

  if (destinations.length === 0 && destRecords.length > 0) {
    const seen = new Set();
    destinations = destRecords
      .filter((d) => {
        const k = normalizeViText(d?.name || "");
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .map((d) => ({
        ...d,
        image: d.imageUrl || DEFAULT_DEST_THUMB,
      }));
  }

  const attractions = Array.from(attractionMap.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi"),
  );

  return {
    success: departures.length > 0 || destinations.length > 0,
    totalActiveTours: activeTours.length,
    departures,
    destinations,
    attractions,
    tours: activeTours.map((t) => ({
      id: t.id,
      title: t.title,
      code: t.code,
      location: t.location,
      destination: t.destination,
      province: t.province,
      region: t.region,
      category: t.category,
      highlights: t.highlights,
      image: t.image || DEFAULT_DEST_THUMB,
    })),
    departureDates: Array.from(dateSet).sort(),
  };
}
