import express from 'express';
import { MongoClient } from 'mongodb';

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ==============================================================================
// 0. CẤU HÌNH VÀ KẾT NỐI DRIVER MONGODB (catalog_db) KÈM IN-MEMORY FALLBACK
// ==============================================================================
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/catalog_db';
const MONGO_DB_NAME = process.env.MONGO_DB_NAME || 'catalog_db';

let mongoClient = null;
let mongoDb = null;
let isMongoConnected = false;

// Hàm khởi tạo và kết nối CSDL MongoDB
const initMongoDb = async () => {
  try {
    mongoClient = new MongoClient(MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(MONGO_DB_NAME);
    isMongoConnected = true;
    console.log(`🍃 [Catalog Service] Kết nối thành công tới MongoDB (${MONGO_DB_NAME})! Sẵn sàng truy vấn Collections.`);

    // Tự động kiểm tra và seed dữ liệu ban đầu nếu database mới khởi tạo
    await seedMongoCollections();
  } catch (err) {
    isMongoConnected = false;
    console.warn(`⚠️ [Catalog Service] Chưa thể kết nối MongoDB (${err.message}). Tự động kích hoạt In-Memory Fallback.`);
  }
};

const seedMongoCollections = async () => {
  if (!isMongoConnected || !mongoDb) return;
  try {
    // 1. Hotels Collection: Chỉ seed khi chưa có dữ liệu trong CSDL
    const hotelsColl = mongoDb.collection('hotels');
    const existingHotelsCount = await hotelsColl.countDocuments();
    if (existingHotelsCount === 0) {
      for (const h of hotels) {
        await hotelsColl.updateOne(
          { id: h.id },
          { $set: { ...h } },
          { upsert: true }
        );
      }
    }

    // 2. Destinations Collection: Chỉ seed khi chưa có dữ liệu trong CSDL
    const destColl = mongoDb.collection('destinations');
    const existingDestCount = await destColl.countDocuments();
    if (existingDestCount === 0) {
      for (const d of destinations) {
        await destColl.updateOne(
          { id: d.id },
          { $set: { ...d } },
          { upsert: true }
        );
      }
    }

    // 3. Tours Collection: Chỉ seed khi chưa có dữ liệu để giữ nguyên chỉnh sửa của Admin
    const toursColl = mongoDb.collection('tours');
    const existingToursCount = await toursColl.countDocuments();
    if (existingToursCount === 0) {
      for (const t of tours) {
        await toursColl.updateOne(
          { id: t.id },
          { $set: { ...t } },
          { upsert: true }
        );
      }
    }

    // 4. Combos Collection: Chỉ seed khi chưa có dữ liệu
    const combosColl = mongoDb.collection('combos');
    const existingCombosCount = await combosColl.countDocuments();
    if (existingCombosCount === 0) {
      for (const c of combos) {
        await combosColl.updateOne(
          { id: c.id },
          { $set: { ...c } },
          { upsert: true }
        );
      }
    }

    // 5. Banners Collection: Đồng bộ CSDL MongoDB
    const bannersColl = mongoDb.collection('banners');
    const existingBannersCount = await bannersColl.countDocuments();
    if (existingBannersCount === 0) {
      for (const b of banners) {
        await bannersColl.updateOne(
          { id: b.id },
          { $set: { ...b } },
          { upsert: true }
        );
      }
    }
    console.log(`🍃 [Catalog Service] Đã đồng bộ đầy đủ dữ liệu CSDL MongoDB (Hotels: ${hotels.length}, Destinations: ${destinations.length}, Tours: ${tours.length}, Combos: ${combos.length}, Banners: ${banners.length})!`);
  } catch (seedErr) {
    console.warn('⚠️ [Catalog Service] Seed MongoDB error:', seedErr.message);
  }
};

// Kích hoạt kết nối MongoDB bất đồng bộ
initMongoDb();

// ==============================================================================
// MÔ PHỎNG DỮ LIỆU CSDL MONGODB (catalog_db) - DÙNG CHO SEED & IN-MEMORY FALLBACK
// Collections: hotels, restaurants, destinations, tours, combos
// ==============================================================================

const defaultTours = [
  // ==================== CÁC TOUR DU LỊCH VIỆT NAM ====================
  {
    id: 101,
    code: "NDSGN846",
    title: "Miền Tây: Cần Thơ – Cà Mau – Đất Mũi – Bạc Liêu – Sóc Trăng",
    slug: "mien-tay-can-tho-ca-mau-dat-mui-bac-lieu-soc-trang",
    location: "Miền Tây",
    destination: "Cần Thơ, Cà Mau, Bạc Liêu, Sóc Trăng",
    region: "Miền Tây Nam Bộ",
    category: "Sông nước - Miền Tây",
    isActive: true,
    price: 4790000,
    originalPrice: 5500000,
    duration: "4 ngày 3 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 82,
    lei: 74,
    rating: 4.9,
    reviewsCount: 312,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
    ],
    featured: true,
    availableSeats: 16,
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-17", "2026-11-24", "2026-11-26", "2026-11-28", "2026-12-01", "2026-12-03"],
    description: "Hành trình xuôi về phương Nam khám phá vùng đất Chín Rồng trù phú, chạm tay vào cột mốc tọa độ quốc gia Đất Mũi Cà Mau, viếng nhà thờ Tắc Sậy, chiêm ngưỡng nhà công tử Bạc Liêu và chùa Chén Kiểu độc đáo.",
    highlights: [
      "Chinh phục điểm cực Nam Tổ quốc - Đất Mũi Cà Mau",
      "Du ngoạn chợ nổi Cái Răng tấp nập buổi sớm",
      "Ghé thăm dinh thự Công tử Bạc Liêu lừng lẫy một thời",
      "Thưởng thức đờn ca tài tử và đặc sản cá lóc nướng trui"
    ]
  },
  {
    id: 102,
    code: "NDNAN866",
    title: "Miền Tây: Vinh – Cần Thơ – Cà Mau – Đất Mũi – Bạc Liêu – Sóc Trăng",
    slug: "mien-tay-vinh-can-tho-ca-mau-dat-mui-bac-lieu-soc-trang",
    location: "Miền Tây",
    destination: "Cần Thơ, Cà Mau, Bạc Liêu, Sóc Trăng",
    region: "Miền Tây Nam Bộ",
    category: "Sông nước - Miền Tây",
    isActive: true,
    price: 6890000,
    originalPrice: 7900000,
    duration: "5 ngày 4 đêm",
    tier: "Tiêu chuẩn",
    transport: "Máy bay",
    esg: 85,
    lei: 78,
    rating: 4.85,
    reviewsCount: 185,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80"
    ],
    featured: true,
    availableSeats: 12,
    departure: "Vinh",
    departureDates: ["2026-11-11", "2026-11-15", "2026-11-25", "2026-12-16"],
    description: "Khởi hành từ sân bay Vinh bay thẳng Cần Thơ, kết nối trọn vẹn dải đất phù sa Tây Nam Bộ với dịch vụ khách sạn 4 sao tiêu chuẩn, ẩm thực phong phú và hướng dẫn viên nhiệt tình.",
    highlights: [
      "Bay thẳng tiện lợi Vinh - Cần Thơ",
      "Check-in rừng đước Năm Căn bạt ngàn",
      "Tham quan chùa Dơi, chùa Đất Sét Sóc Trăng",
      "Tiệc lẩu mắm miền Tây thơm nức tiếng"
    ]
  },
  {
    id: 103,
    code: "NDDAD102",
    title: "Đà Nẵng – Phố Cổ Hội An – Bà Nà Hills – Cầu Vàng 4N3Đ",
    slug: "da-nang-pho-co-hoi-an-ba-na-hills-cau-vang-4n3d",
    location: "Đà Nẵng",
    destination: "Đà Nẵng, Hội An, Bà Nà Hills",
    region: "Miền Trung",
    category: "Văn hóa - Lịch sử",
    isActive: true,
    price: 4890000,
    originalPrice: 5600000,
    duration: "4 ngày 3 đêm",
    tier: "Tiêu chuẩn",
    transport: "Máy bay",
    esg: 88,
    lei: 80,
    rating: 4.9,
    reviewsCount: 420,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80"
    ],
    featured: true,
    availableSeats: 20,
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-08", "2026-11-12", "2026-11-14", "2026-11-20", "2026-11-22", "2026-11-28"],
    description: "Tour di sản miền Trung đẳng cấp chiêm ngưỡng kiệt tác Cầu Vàng sừng sững trên mây, dạo phố cổ Hội An rực rỡ sắc màu đèn lồng và tắm biển Mỹ Khê xinh đẹp.",
    highlights: [
      "Cáp treo Bà Nà Hills & check-in Cầu Vàng",
      "Thả đèn hoa đăng cầu an trên sông Hoài",
      "Khám phá danh thắng Ngũ Hành Sơn kỳ bí"
    ]
  },
  {
    id: 104,
    code: "NDHAN305",
    title: "Khám Phá Vịnh Hạ Long – Du Thuyền 5 Sao – Đảo Cát Bà 3N2Đ",
    slug: "kham-pha-vinh-ha-long-du-thuyen-5-sao-dao-cat-ba-3n2d",
    location: "Hạ Long",
    destination: "Quảng Ninh, Vịnh Hạ Long, Cát Bà",
    region: "Miền Bắc",
    category: "Biển đảo",
    isActive: true,
    price: 3450000,
    originalPrice: 4200000,
    duration: "3 ngày 2 đêm",
    tier: "Cao cấp",
    transport: "Xe & Du thuyền",
    esg: 90,
    lei: 84,
    rating: 4.95,
    reviewsCount: 280,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80"
    ],
    featured: true,
    availableSeats: 15,
    departure: "Hà Nội",
    departureDates: ["2026-11-08", "2026-11-13", "2026-11-14", "2026-11-21", "2026-11-27"],
    description: "Hành trình nghỉ dưỡng trên du thuyền 5 sao đẳng cấp giữa kỳ quan thiên nhiên thế giới Vịnh Hạ Long, tham quan hang Sửng Sốt, chèo kayak vịnh Lan Hạ.",
    highlights: [
      "Nghỉ đêm trên du thuyền 5 sao giữa lòng kỳ quan",
      "Chèo kayak len lỏi qua hang Luồn tuyệt mỹ",
      "Tiệc Sunset Party ngắm hoàng hôn buông xuống vịnh"
    ]
  },
  {
    id: 105,
    code: "NDPQC401",
    title: "Phú Quốc – Cáp Treo Hòn Thơm – Tour Cano 4 Đảo Lặn San Hô 4N3Đ",
    slug: "phu-quoc-cap-treo-hon-thom-tour-cano-4-dao-lan-san-ho-4n3d",
    location: "Phú Quốc",
    destination: "Kiên Giang, Đảo Ngọc Phú Quốc",
    region: "Biển Đảo",
    category: "Biển đảo",
    isActive: true,
    price: 5290000,
    originalPrice: 6500000,
    duration: "4 ngày 3 đêm",
    tier: "Cao cấp",
    transport: "Máy bay",
    esg: 86,
    lei: 82,
    rating: 4.9,
    reviewsCount: 390,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80"
    ],
    featured: true,
    availableSeats: 18,
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-18", "2026-11-22", "2026-11-26"],
    description: "Khám phá đảo ngọc Phú Quốc với cáp treo vượt biển 3 dây dài nhất thế giới, cano cao tốc lặn ngắm san hô tại Hòn Mây Rút, Hòn Gầm Ghì và check-in Cầu Hôn.",
    highlights: [
      "Cáp treo Hòn Thơm & công viên nước Aquatopia",
      "Cano khám phá 4 hòn đảo đẹp nhất vịnh Thái Lan",
      "Chụp ảnh flycam và lặn ngắm rạn san hô tự nhiên"
    ]
  },
  {
    id: 106,
    code: "NDDLA208",
    title: "Đà Lạt – Cao Nguyên Hoa – Đồi Chè Cầu Đất – Thác Datanla 3N2Đ",
    slug: "da-lat-cao-nguyen-hoa-doi-che-cau-dat-thac-datanla-3n2d",
    location: "Đà Lạt",
    destination: "Lâm Đồng, Đà Lạt, Hồ Tuyền Lâm",
    region: "Tây Nguyên",
    category: "Núi non - Nghỉ dưỡng",
    isActive: true,
    price: 2650000,
    originalPrice: 3200000,
    duration: "3 ngày 2 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 84,
    lei: 76,
    rating: 4.85,
    reviewsCount: 260,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
    ],
    featured: false,
    availableSeats: 25,
    departure: "TP. Hồ Chí Minh",
    departureDates: ["2026-11-08", "2026-11-13", "2026-11-15", "2026-11-20", "2026-11-22", "2026-11-27"],
    description: "Tận hưởng không khí se lạnh cao nguyên Đà Lạt, thưởng ngoạn đồi chè Cầu Đất săn mây, trải nghiệm máng trượt thác Datanla và nhâm nhi cà phê ngắm đồi thông.",
    highlights: [
      "Săn mây sớm tại đồi chè Cầu Đất ngút ngàn",
      "Trải nghiệm đường trượt máng băng rừng dài nhất châu Á",
      "Thưởng thức buffet rau Leguda tươi sạch không giới hạn"
    ]
  },
  {
    id: 107,
    code: "NDNTR302",
    title: "Nha Trang – Vịnh San Hô – Tháp Bà Ponagar – Suối Khoáng I-Resort 3N2Đ",
    slug: "nha-trang-vinh-san-ho-thap-ba-ponagar-suoi-khoang-3n2d",
    location: "Nha Trang",
    destination: "Khánh Hòa, Nha Trang, Đảo Hòn Tre",
    region: "Miền Trung",
    category: "Biển đảo",
    isActive: true,
    price: 3290000,
    originalPrice: 3900000,
    duration: "3 ngày 2 đêm",
    tier: "Tiết kiệm",
    transport: "Xe",
    esg: 80,
    lei: 72,
    rating: 4.8,
    reviewsCount: 210,
    image: "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80"
    ],
    featured: false,
    availableSeats: 20,
    departure: "Đà Nẵng",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-20", "2026-11-25"],
    description: "Kỳ nghỉ biển sôi động tại vịnh biển Nha Trang thơ mộng, tắm bùn khoáng nóng thư giãn, thưởng thức hải sản tươi sống và viếng quần thể tháp Chăm Ponagar cổ kính.",
    highlights: [
      "Du thuyền tham quan Vịnh San Hô thơ mộng",
      "Thư giãn ngâm khoáng nóng và tắm bùn thảo dược",
      "Khám phá kiến trúc đền tháp Chăm cổ hơn 1000 năm tuổi"
    ]
  },
  {
    id: 108,
    code: "NDSAP115",
    title: "Sa Pa – Chinh Phục Đỉnh Fansipan – Bản Cát Cát – Đèo Ô Quy Hồ 2N1Đ",
    slug: "sa-pa-chinh-phuc-dinh-fansipan-ban-cat-cat-deo-o-quy-ho-2n1d",
    location: "Sa Pa",
    destination: "Lào Cai, Sa Pa, Fansipan",
    region: "Miền Bắc",
    category: "Núi non - Khám phá",
    isActive: true,
    price: 2190000,
    originalPrice: 2800000,
    duration: "2 ngày 1 đêm",
    tier: "Tiêu chuẩn",
    transport: "Xe",
    esg: 85,
    lei: 75,
    rating: 4.75,
    reviewsCount: 195,
    image: "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=800&q=80"
    ],
    featured: false,
    availableSeats: 14,
    departure: "Hà Nội",
    departureDates: ["2026-11-08", "2026-11-14", "2026-11-21", "2026-11-28"],
    description: "Chạm tay vào 'Nóc nhà Đông Dương' ở độ cao 3.143m bằng cáp treo hiện đại, săn mây bồng bềnh tại đèo Ô Quy Hồ và trải nghiệm văn hóa bản Cát Cát.",
    highlights: [
      "Chinh phục đỉnh Fansipan 3.143m huyền thoại",
      "Check-in Cổng trời Ô Quy Hồ hùng vĩ",
      "Thưởng thức đặc sản thắng cố, cá tầm Sa Pa"
    ]
  },
  {
    id: 109,
    code: "NDHGI502",
    title: "Hà Giang – Cột Cờ Lũng Cú – Du Thuyền Sông Nho Quế – Mã Pí Lèng 3N2Đ",
    slug: "ha-giang-cot-co-lung-cu-song-nho-que-ma-pi-leng-3n2d",
    location: "Hà Giang",
    destination: "Hà Giang, Đồng Văn, Mèo Vạc",
    region: "Miền Bắc",
    category: "Núi non - Khám phá",
    isActive: true,
    price: 2990000,
    originalPrice: 3500000,
    duration: "3 ngày 2 đêm",
    tier: "Tiêu chuẩn",
    transport: "Xe",
    esg: 87,
    lei: 79,
    rating: 4.9,
    reviewsCount: 220,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
    ],
    featured: false,
    availableSeats: 12,
    departure: "Hà Nội",
    departureDates: ["2026-11-10", "2026-11-14", "2026-11-20", "2026-11-27"],
    description: "Cung đường hoa tam giác mạch hùng vĩ qua đèo Mã Pí Lèng, ngồi thuyền lướt nhẹ trên dòng sông Nho Quế xanh ngọc bích và chạm tay điểm cực Bắc Lũng Cú.",
    highlights: [
      "Đi thuyền hẻm vực Tu Sản sông Nho Quế",
      "Chinh phục 'Tứ đại đỉnh đèo' Mã Pí Lèng",
      "Check-in Cột cờ Lũng Cú thiêng liêng"
    ]
  }
];

let tours = JSON.parse(JSON.stringify(defaultTours));

// ==============================================================================
// DANH SÁCH BANNER QUẢNG CÁO HERO PROMO (ĐỘNG, QUẢN TRỊ VIÊN CÓ THỂ CHỈNH SỬA)
// ==============================================================================
const defaultBanners = [
  {
    id: "banner-1",
    title: "Du Thuyền Vịnh Hạ Long – Huyền Bí Miền Di Sản Kỳ Quan",
    subtitle: "Hành trình nghỉ dưỡng 5 sao thưởng ngoạn hoàng hôn trên vịnh ngọc, ẩm thực hải sản thượng hạng và trải nghiệm chèo thuyền kayak.",
    badge: "KHUYẾN MÃI MÙA VÀNG",
    badgeIcon: "fa-bolt",
    secondaryBadge: "★ Top 1 Vịnh Biển Đẹp Nhất Thế Giới",
    dealBadge: "",
    countdownSeconds: 8098,
    accentTone: "amber",
    bgGradient: "from-slate-900 via-amber-950 to-slate-900",
    price: 3290000,
    priceDisplay: "3.290.000 ₫",
    priceLabel: "Giá trọn gói chỉ từ",
    originalPrice: 4800000,
    buttonText: "Khám phá ngay",
    hotline: "1800 646 888",
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-ship",
    isActive: true,
    sortOrder: 1,
    tourId: 104,
    tour: {
      id: 104,
      code: "NDHAN305",
      title: "Khám Phá Vịnh Hạ Long – Du Thuyền 5 Sao – Đảo Cát Bà 3N2Đ",
      location: "Hạ Long",
      category: "Biển đảo",
      price: 3290000,
      originalPrice: 4800000,
      duration: "3 ngày 2 đêm",
      departure: "Hà Nội",
      transport: "Xe & Du thuyền 5 sao",
      rating: 4.95,
      reviewsCount: 280,
      availableSeats: 15,
      tier: "Cao cấp",
      esg: 90,
      lei: 84,
      image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80"
      ],
      description: "Hành trình nghỉ dưỡng trên du thuyền 5 sao đẳng cấp giữa kỳ quan thiên nhiên thế giới Vịnh Hạ Long, tham quan hang Sửng Sốt, chèo kayak vịnh Lan Hạ.",
      highlights: [
        "Nghỉ đêm trên du thuyền 5 sao giữa lòng kỳ quan",
        "Chèo kayak len lỏi qua hang Luồn tuyệt mỹ",
        "Tiệc Sunset Party ngắm hoàng hôn buông xuống vịnh",
        "Ẩm thực hải sản thượng hạng trên du thuyền"
      ],
      departureDates: ["2026-12-10", "2026-12-18", "2026-12-25"]
    }
  },
  {
    id: "banner-2",
    title: "Phú Quốc Sunset Sanato & Grand World Không Ngủ",
    subtitle: "Tận hưởng làn nước ngọc bích bãi Sao, ngắm hoàng hôn rực rỡ từ hồ bơi vô cực resort 5 sao và vé cáp treo Hòn Thơm miễn phí.",
    badge: "THIÊN ĐƯỜNG NGHỈ DƯỠNG",
    badgeIcon: "fa-sun",
    secondaryBadge: "🔥 Giảm 1.000.000đ khi thanh toán VNPAY-QR",
    dealBadge: "Tiết kiệm tới 35%",
    discountNote: "(Tiết kiệm 35%)",
    countdownSeconds: 0,
    accentTone: "cyan",
    bgGradient: "from-slate-900 via-sky-950 to-slate-900",
    price: 2690000,
    priceDisplay: "2.690.000 ₫",
    priceLabel: "Giá combo chỉ từ",
    originalPrice: 4150000,
    buttonText: "Săn Deal Hot",
    hotline: "1800 646 888",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-umbrella-beach",
    isActive: true,
    sortOrder: 2,
    tourId: 105,
    tour: {
      id: 105,
      code: "NDPQC401",
      title: "Phú Quốc – Cáp Treo Hòn Thơm – Sunset Sanato & Grand World 4N3Đ",
      location: "Phú Quốc",
      category: "Biển đảo",
      price: 2690000,
      originalPrice: 4150000,
      duration: "4 ngày 3 đêm",
      departure: "TP. Hồ Chí Minh",
      transport: "Máy bay khứ hồi & Xe đưa đón",
      rating: 4.9,
      reviewsCount: 390,
      availableSeats: 18,
      tier: "Cao cấp",
      esg: 86,
      lei: 82,
      image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80"
      ],
      description: "Khám phá đảo ngọc Phú Quốc với cáp treo vượt biển Hòn Thơm, lặn ngắm san hô và nghỉ dưỡng resort 5 sao bên bờ biển.",
      highlights: [
        "Cáp treo Hòn Thơm & công viên nước Aquatopia",
        "Nghỉ dưỡng resort 5 sao có hồ bơi vô cực",
        "Check-in Sunset Sanato & Grand World không ngủ"
      ],
      departureDates: ["2026-12-12", "2026-12-20", "2027-01-04"]
    }
  },
  {
    id: "banner-3",
    title: "Sa Pa – Chinh Phục Đỉnh Fansipan – Săn Mây Tây Bắc",
    subtitle: "Trải nghiệm cáp treo chạm nóc nhà Đông Dương 3.143m, dạo bước bản Cát Cát thơ mộng và đèo Ô Quy Hồ hùng vĩ giữa núi rừng Tây Bắc.",
    badge: "KHÁM PHÁ TÂY BẮC",
    badgeIcon: "fa-mountain-sun",
    secondaryBadge: "🏔️ Tặng vé cáp treo Fansipan & buffet",
    dealBadge: "Bảo hiểm du lịch trọn gói",
    discountNote: "(Bao trọn vé tham quan)",
    countdownSeconds: 0,
    accentTone: "pink",
    bgGradient: "from-slate-900 via-rose-950 to-slate-900",
    price: 2990000,
    priceDisplay: "2.990.000 ₫",
    priceLabel: "Giá tour chỉ từ",
    originalPrice: 3690000,
    buttonText: "Đặt Tour Ngay",
    hotline: "1800 646 888",
    image: "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=1600&q=85",
    watermarkIcon: "fa-mountain-sun",
    isActive: true,
    sortOrder: 3,
    tourId: 108,
    tour: {
      id: 108,
      code: "NDSAP115",
      title: "Sa Pa – Chinh Phục Đỉnh Fansipan – Bản Cát Cát – Đèo Ô Quy Hồ 3N2Đ",
      location: "Sa Pa",
      category: "Núi non - Khám phá",
      price: 2990000,
      originalPrice: 3690000,
      duration: "3 ngày 2 đêm",
      departure: "Hà Nội",
      transport: "Xe giường nằm cao cấp & Cáp treo",
      rating: 4.92,
      reviewsCount: 215,
      availableSeats: 14,
      tier: "Cao cấp",
      esg: 88,
      lei: 84,
      image: "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?auto=format&fit=crop&w=1200&q=80"
      ],
      description: "Chạm tay vào nóc nhà Đông Dương ở độ cao 3.143m bằng cáp treo hiện đại, săn mây bồng bềnh tại đèo Ô Quy Hồ và trải nghiệm văn hóa bản Cát Cát.",
      highlights: [
        "Cáp treo Sun World Fansipan chinh phục đỉnh 3.143m",
        "Check-in Cổng trời Ô Quy Hồ & Cầu Kính Rồng Mây",
        "Nghỉ dưỡng khách sạn 4 sao trung tâm thị xã Sa Pa",
        "Thưởng thức lẩu cá tầm, thịt lợn bản đặc sản Tây Bắc"
      ],
      departureDates: ["2026-12-14", "2026-12-22", "2027-01-05"]
    }
  }
];

let banners = JSON.parse(JSON.stringify(defaultBanners));

// ==============================================================================
// DANH SÁCH COMBO TIẾT KIỆM (VÉ MÁY BAY / XE + KHÁCH SẠN / RESORT CAO CẤP)
// ==============================================================================

let combos = [
  {
    id: 401,
    code: "CB-DAD-501",
    title: "Đà Nẵng: Combo 3N2Đ Vé máy bay khứ hồi + Furama Resort 5 sao & Buffet sáng",
    slug: "da-nang-combo-3n2d-ve-may-bay-furama-resort-5-sao",
    departure: "TP. Hồ Chí Minh",
    destination: "Đà Nẵng",
    location: "Đà Nẵng",
    duration: "3 ngày 2 đêm",
    hotel: "Furama Resort Đà Nẵng",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietnam Airlines",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 4890000,
    price: 3390000,
    discountPercent: 30,
    savings: 1500000,
    rating: 4.95,
    reviewsCount: 342,
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Superior Hướng Vườn",
    inclusions: [
      "Vé máy bay khứ hồi gồm 20kg ký gửi + 12kg xách tay",
      "02 đêm nghỉ tại Furama Resort 5 sao sát biển Mỹ Khê",
      "Buffet sáng hải sản chuẩn quốc tế hàng ngày",
      "Miễn phí xe đưa đón sân bay Đà Nẵng 2 chiều",
      "Tự do sử dụng 3 hồ bơi vô cực & bãi biển riêng"
    ],
    tags: ["Bán Chạy Nhất", "Tiết Kiệm 30%", "Resort 5 Sao"],
    featured: true,
    availableSeats: 18,
    validDates: "Áp dụng cả tuần & cuối tuần"
  },
  {
    id: 402,
    code: "CB-PQC-502",
    title: "Phú Quốc: Combo 3N2Đ Vé máy bay khứ hồi + Vinpearl Resort & Spa 5 sao + Vé VinWonders",
    slug: "phu-quoc-combo-3n2d-ve-may-bay-vinpearl-resort-vinwonders",
    departure: "Hà Nội",
    destination: "Phú Quốc",
    location: "Phú Quốc",
    duration: "3 ngày 2 đêm",
    hotel: "Vinpearl Resort & Spa Phú Quốc",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietjet Air / Bamboo",
    comboType: "Máy bay + Khách sạn + Vui chơi",
    originalPrice: 6200000,
    price: 4390000,
    discountPercent: 29,
    savings: 1810000,
    rating: 4.9,
    reviewsCount: 285,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Deluxe Hướng Biển",
    inclusions: [
      "Vé máy bay khứ hồi Hà Nội - Phú Quốc khứ hồi",
      "02 đêm lưu trú tại Vinpearl Resort 5 sao đẳng cấp Bãi Dài",
      "Buffet sáng cao cấp cho 02 người lớn mỗi ngày",
      "Tặng vé vui chơi không giới hạn tại VinWonders & Safari",
      "Xe bus VinBus đưa đón sân bay và nội khu miễn phí"
    ],
    tags: ["Combo Gia Đình", "Trọn Gói Vui Chơi", "Resort 5 Sao"],
    featured: true,
    availableSeats: 15,
    validDates: "Khởi hành hàng ngày"
  },
  {
    id: 403,
    code: "CB-VTU-401",
    title: "Vũng Tàu: Combo 2N1Đ Xe Limousine đưa đón tận nơi + The Imperial Hotel 5 sao",
    slug: "vung-tau-combo-2n1d-xe-limousine-the-imperial-hotel",
    departure: "TP. Hồ Chí Minh",
    destination: "Vũng Tàu",
    location: "Vũng Tàu",
    duration: "2 ngày 1 đêm",
    hotel: "The IMPERIAL Hotel Vũng Tàu",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 2800000,
    price: 1990000,
    discountPercent: 28,
    savings: 810000,
    rating: 4.88,
    reviewsCount: 410,
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Deluxe City View phong cách Hoàng Gia",
    inclusions: [
      "Xe Limousine 9 chỗ đưa đón tận nhà TP.HCM - Vũng Tàu",
      "01 đêm tại khách sạn 5 sao cổ điển sang trọng bậc nhất Vũng Tàu",
      "Buffet sáng phong phú tại nhà hàng Dining Room",
      "Miễn phí sử dụng Beach Club riêng biệt và hồ bơi ngoài trời",
      "Giảm 15% tất cả dịch vụ ẩm thực & Spa"
    ],
    tags: ["Nghỉ Dưỡng Cuối Tuần", "Xe Đưa Đón Tận Nhà"],
    featured: true,
    availableSeats: 20,
    validDates: "Khởi hành hàng ngày"
  },
  {
    id: 404,
    code: "CB-NTR-504",
    title: "Nha Trang: Combo 3N2Đ Vé máy bay khứ hồi + Amiana Resort 5 sao & Tắm bùn khoáng",
    slug: "nha-trang-combo-3n2d-ve-may-bay-amiana-resort",
    departure: "Hà Nội",
    destination: "Nha Trang",
    location: "Nha Trang",
    duration: "3 ngày 2 đêm",
    hotel: "Amiana Resort Nha Trang",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Vietnam Airlines",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 5900000,
    price: 4190000,
    discountPercent: 29,
    savings: 1710000,
    rating: 4.92,
    reviewsCount: 195,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Deluxe Villa Hướng Biển",
    inclusions: [
      "Vé máy bay khứ hồi gồm hành lý xách tay & ký gửi",
      "02 đêm nghỉ tại Resort biệt lập vịnh Nha Trang",
      "Buffet sáng hàng ngày ngắm bình minh trên biển",
      "Tặng 01 liệu trình tắm bùn khoáng nóng thư giãn cho 2 khách",
      "Xe đưa đón vào trung tâm thành phố theo lịch trình"
    ],
    tags: ["Nghỉ Dưỡng Đẳng Cấp", "Bao Gồm Tắm Bùn", "Resort 5 Sao"],
    featured: true,
    availableSeats: 14,
    validDates: "Áp dụng đến hết tháng 12/2026"
  },
  {
    id: 405,
    code: "CB-QNH-505",
    title: "Quy Nhơn: Combo 3N2Đ Vé máy bay + FLC Luxury Resort 5 sao & Vé Kỳ Co - Eo Gió",
    slug: "quy-nhon-combo-3n2d-ve-may-bay-flc-luxury-resort",
    departure: "TP. Hồ Chí Minh",
    destination: "Quy Nhơn",
    location: "Quy Nhơn",
    duration: "3 ngày 2 đêm",
    hotel: "FLC Luxury Resort Quy Nhơn",
    hotelStars: 5,
    vehicle: "Máy bay",
    airline: "Bamboo Airways",
    comboType: "Máy bay + Khách sạn",
    originalPrice: 4700000,
    price: 3290000,
    discountPercent: 30,
    savings: 1410000,
    rating: 4.85,
    reviewsCount: 160,
    image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Villa Hướng Biển Kèm Hồ Bơi Riêng",
    inclusions: [
      "Vé máy bay khứ hồi TP.HCM - Phù Cát (Quy Nhơn)",
      "02 đêm nghỉ tại FLC Luxury Resort 5 sao sang trọng",
      "Buffet sáng quốc tế ngắm vịnh biển Nhơn Lý",
      "Tặng tour cano khám phá biển Kỳ Co - Eo Gió lặn ngắm san hô",
      "Xe đưa đón sân bay Phù Cát 2 chiều miễn phí"
    ],
    tags: ["Check-in Kỳ Co", "Hồ Bơi Riêng", "Tiết Kiệm 30%"],
    featured: true,
    availableSeats: 16,
    validDates: "Khởi hành hàng ngày"
  },
  {
    id: 406,
    code: "CB-DLA-402",
    title: "Đà Lạt: Combo 3N2Đ Xe Limousine giường nằm đôi + Dalat Edensee Lake Resort 5 sao",
    slug: "da-lat-combo-3n2d-xe-limousine-dalat-edensee-resort",
    departure: "TP. Hồ Chí Minh",
    destination: "Đà Lạt",
    location: "Đà Lạt",
    duration: "3 ngày 2 đêm",
    hotel: "Dalat Edensee Lake Resort & Spa",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 3800000,
    price: 2690000,
    discountPercent: 29,
    savings: 1110000,
    rating: 4.9,
    reviewsCount: 230,
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Mimosa Superior Hướng Hồ Tuyền Lâm",
    inclusions: [
      "Vé xe Limousine phòng nằm đôi cao cấp TP.HCM - Đà Lạt khứ hồi",
      "02 đêm nghỉ dưỡng ven hồ Tuyền Lâm thông reo lãng mạn",
      "Buffet sáng phong phú phong cách Âu - Á mỗi ngày",
      "Miễn phí chèo thuyền kayak và bắn cung trên hồ",
      "Xe bus đưa đón ra trung tâm chợ Đà Lạt miễn phí"
    ],
    tags: ["Combo Cặp Đôi", "Săn Mây Hồ Tuyền Lâm"],
    featured: true,
    availableSeats: 22,
    validDates: "Khởi hành hàng ngày"
  },
  {
    id: 407,
    code: "CB-SPA-507",
    title: "Sa Pa: Combo 3N2Đ Xe Limousine VIP + Silk Path Grand Resort 5 sao + Vé Cáp Treo Fansipan",
    slug: "sa-pa-combo-3n2d-xe-limousine-silk-path-fansipan",
    departure: "Hà Nội",
    destination: "Sa Pa",
    location: "Sa Pa",
    duration: "3 ngày 2 đêm",
    hotel: "Silk Path Grand Resort & Spa Sapa",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn + Vui chơi",
    originalPrice: 4900000,
    price: 3490000,
    discountPercent: 29,
    savings: 1410000,
    rating: 4.94,
    reviewsCount: 310,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Classic Garden View ngắm dãy Hoàng Liên Sơn",
    inclusions: [
      "Xe Dcar Limousine VIP Hà Nội - Sa Pa khứ hồi đón trả tận nơi",
      "02 đêm nghỉ dưỡng tại khu resort đẳng cấp 5 sao kiến trúc Pháp",
      "Buffet sáng hàng ngày tại nhà hàng Samu",
      "Tặng vé cáp treo Sun World Fansipan Legend chinh phục Nóc nhà Đông Dương",
      "Miễn phí bể bơi nước nóng bốn mùa view mây núi"
    ],
    tags: ["Chinh Phục Fansipan", "Resort 5 Sao", "Hồ Bơi Nước Nóng"],
    featured: true,
    availableSeats: 16,
    validDates: "Khởi hành hàng ngày"
  },
  {
    id: 408,
    code: "CB-HLG-508",
    title: "Hạ Long: Combo 2N1Đ Xe đưa đón Hà Nội + Du thuyền 5 sao vịnh Di Sản & Trọn gói 4 bữa",
    slug: "ha-long-combo-2n1d-du-thuyen-5-sao-vinh-ha-long",
    departure: "Hà Nội",
    destination: "Hạ Long",
    location: "Hạ Long",
    duration: "2 ngày 1 đêm",
    hotel: "Du thuyền Catherine / Ambassador Cruise 5 sao",
    hotelStars: 5,
    vehicle: "Xe",
    airline: null,
    comboType: "Xe + Khách sạn",
    originalPrice: 4200000,
    price: 2990000,
    discountPercent: 28,
    savings: 1210000,
    rating: 4.96,
    reviewsCount: 450,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80"
    ],
    roomType: "Phòng Junior Suite có ban công riêng view trọn vịnh",
    inclusions: [
      "Xe du lịch đời mới cao tốc Hà Nội - Hạ Long khứ hồi",
      "01 đêm hải trình trên du thuyền 5 sao đẳng cấp thế giới",
      "Trọn gói 04 bữa ăn thượng hạng (Buffet hải sản, tiệc tối canape)",
      "Vé tham quan vịnh, hang Sửng Sốt, chèo kayak hang Luồn, đảo Ti Tốp",
      "Bể sục Jacuzzi bốn mùa và lớp học Taichi ngắm bình minh"
    ],
    tags: ["Du Thuyền 5 Sao", "Trọn Gói 4 Bữa", "Kỳ Quan Thế Giới"],
    featured: true,
    availableSeats: 20,
    validDates: "Khởi hành hàng ngày"
  }
];

const hotels = [
  // ==================== VŨNG TÀU ====================
  {
    id: 'htl_imperial_vt',
    name: 'Khách sạn The IMPERIAL Vũng Tàu',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '159 Thùy Vân, Bãi Sau, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'hotel',
    stars: 5,
    rating: 8.5,
    ratingText: 'Rất tốt',
    reviewsCount: 1420,
    pricePerNight: 3666667,
    availableRooms: 15,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Miễn phí hồ bơi, gym...', 'Air conditioner', '+13'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Điều hòa', 'Phòng gym', 'Wifi miễn phí', 'Bãi biển riêng', 'Spa cao cấp'],
    description: 'Khách sạn phong cách cổ điển hoàng gia châu Âu duy nhất tọa lạc ngay tại Bãi Sau, sở hữu bãi biển riêng và câu lạc bộ bãi biển đẳng cấp.',
    featured: true,
    roomsAvailable: [
      { id: 'r1', name: 'Phòng Deluxe Hướng Biển', bed: '1 giường đôi cực lớn', capacity: '2 người lớn', price: 3666667 },
      { id: 'r2', name: 'Phòng Grand Suite Hoàng Gia', bed: '2 giường đôi lớn', capacity: '4 người lớn', price: 5890000 }
    ],
    reviews: [
      { userName: 'Hoàng Long', rating: 5, comment: 'Kiến trúc hoàng gia đẳng cấp, bãi biển riêng sạch đẹp.' }
    ]
  },
  {
    id: 'htl_pullman_vt',
    name: 'Pullman Vũng Tàu',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '15 Thi Sách, Thắng Tam, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'hotel',
    stars: 5,
    rating: 8.8,
    ratingText: 'Rất tốt',
    reviewsCount: 980,
    pricePerNight: 2450000,
    availableRooms: 20,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Hồ bơi người lớn & trẻ em', 'Air conditioner', '+15'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Trung tâm thể hình 24/7', 'Điều hòa', 'Nhà hàng quốc tế', 'Wifi miễn phí'],
    description: 'Trung tâm hội nghị và khách sạn 5 sao mang thương hiệu Accor quốc tế với kiến trúc mái vòm độc đáo và dịch vụ thượng lưu.',
    featured: true,
    roomsAvailable: [
      { id: 'r3', name: 'Superior Room City View', bed: '1 giường King hoặc 2 giường Twin', capacity: '2 người lớn', price: 2450000 },
      { id: 'r4', name: 'Executive Suite Sea View', bed: '1 giường King siêu rộng', capacity: '2 người lớn', price: 4200000 }
    ],
    reviews: [
      { userName: 'Minh Thảo', rating: 4.8, comment: 'Buffet sáng rất đa dạng, hồ bơi rộng rãi cho trẻ em.' }
    ]
  },
  {
    id: 'htl_marinabay_vt',
    name: 'Marina Bay Vung Tau Resort & Spa',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '115 Trần Phú, Phường 5, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'resort',
    stars: 5,
    rating: 9.1,
    ratingText: 'Xuất sắc',
    reviewsCount: 1150,
    pricePerNight: 3120000,
    availableRooms: 10,
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Hồ bơi vô cực ngắm hoàng hôn', 'Air conditioner', '+18'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Spa cao cấp', 'Xe đưa đón', 'Wifi miễn phí'],
    description: 'Khu nghỉ dưỡng 5 sao nằm biệt lập bên bờ biển Sao Mai với hồ bơi vô cực sát biển ngắm hoàng hôn lãng mạn nhất Vũng Tàu.',
    featured: true,
    roomsAvailable: [
      { id: 'r5', name: 'Deluxe Ocean Front Bungalow', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: 3120000 },
      { id: 'r6', name: 'Premier Villa Private Pool', bed: '2 giường King', capacity: '4 người lớn', price: 7500000 }
    ],
    reviews: [
      { userName: 'Quang Dũng', rating: 5, comment: 'View hoàng hôn trên biển đẹp mê hồn, phòng ốc mới tinh!' }
    ]
  },
  {
    id: 'htl_vias_vt',
    name: 'Vias Hotel Vũng Tàu',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '179 Thùy Vân, Bãi Sau, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'hotel',
    stars: 4,
    rating: 8.9,
    ratingText: 'Tuyệt vời',
    reviewsCount: 860,
    pricePerNight: 1890000,
    availableRooms: 18,
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Hồ bơi chân mây tầng thượng', 'Air conditioner', '+12'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Sky Bar', 'Điều hòa', 'Wifi miễn phí'],
    description: 'Khách sạn phong cách trẻ trung hiện đại đối diện bãi cát vàng Bãi Sau với Sky Bar và hồ bơi vô cực ôm trọn tầm nhìn biển.',
    featured: false,
    roomsAvailable: [
      { id: 'r7', name: 'Premier Ocean View Room', bed: '1 giường Queen', capacity: '2 người lớn', price: 1890000 }
    ],
    reviews: [
      { userName: 'Thanh Nhàn', rating: 4.9, comment: 'Hồ bơi tầng thượng chill cực đỉnh, nhân viên thân thiện.' }
    ]
  },
  {
    id: 'htl_mercure_vt',
    name: 'Mercure Vũng Tàu',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '03 Hạ Long, Phường 2, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'resort',
    stars: 4,
    rating: 8.7,
    ratingText: 'Rất tốt',
    reviewsCount: 740,
    pricePerNight: 2250000,
    availableRooms: 12,
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Bãi biển riêng tư', 'Air conditioner', '+14'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Nhà hàng bên biển', 'Điều hòa', 'Wifi miễn phí'],
    description: 'Khu nghỉ dưỡng phong cách Địa Trung Hải ôm trọn sườn đồi và bờ biển Bãi Dứa, không gian yên bình và riêng tư tuyệt đối.',
    featured: false,
    roomsAvailable: [
      { id: 'r8', name: 'Standard Room Sea Facing', bed: '1 giường King', capacity: '2 người lớn', price: 2250000 }
    ],
    reviews: [
      { userName: 'Anh Tuấn', rating: 4.8, comment: 'Sát mép biển ngắm sóng vỗ dạt dào rất thư thái.' }
    ]
  },
  {
    id: 'htl_malibu_vt',
    name: 'Malibu Hotel Vũng Tàu',
    destination: 'Vũng Tàu',
    city: 'Vũng Tàu',
    address: '263 Lê Hồng Phong, Phường 8, TP. Vũng Tàu',
    shortAddress: 'Vung Tau',
    type: 'hotel',
    stars: 4,
    rating: 8.4,
    ratingText: 'Rất tốt',
    reviewsCount: 680,
    pricePerNight: 1590000,
    availableRooms: 25,
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Complimentary breakfast', 'Hồ bơi chân mây', 'Air conditioner', '+10'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Điều hòa', 'Phòng gym', 'Wifi miễn phí'],
    description: 'Tòa nhà kiến trúc hiện đại tại trung tâm thành phố Vũng Tàu với hồ bơi chân mây tầng cao view toàn cảnh biển và núi.',
    featured: false,
    roomsAvailable: [
      { id: 'r9', name: 'Deluxe Plus Room', bed: '1 giường King hoặc 2 giường đơn', capacity: '2 người lớn', price: 1590000 }
    ],
    reviews: [
      { userName: 'Kim Ngân', rating: 4.5, comment: 'Vị trí thuận tiện đi lại, phòng ốc rộng rãi.' }
    ]
  },

  // ==================== ĐÀ NẴNG ====================
  {
    id: 'htl_dn_01',
    name: 'Danang Marriott Resort & Spa',
    destination: 'Đà Nẵng',
    city: 'Đà Nẵng',
    address: '7 Trường Sa, Ngũ Hành Sơn, Đà Nẵng',
    shortAddress: 'Da Nang',
    type: 'resort',
    stars: 5,
    pricePerNight: 2850000,
    availableRooms: 12,
    rating: 9.2,
    ratingText: 'Xuất sắc',
    reviewsCount: 1650,
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    images: ['https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'],
    tags: ['Bữa sáng thượng hạng', 'Bể bơi vô cực', 'Bãi biển riêng'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Bãi biển riêng', 'Spa cao cấp', 'Phòng gym', 'Điều hòa'],
    description: 'Khu nghỉ dưỡng 5 sao sang trọng bên bờ biển Non Nước với hồ bơi vô cực trải dài và dịch vụ quốc tế đỉnh cao.',
    featured: true,
    roomsAvailable: [
      { id: 'r_dn_1', name: 'Deluxe Ocean View', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: 2850000 },
      { id: 'r_dn_2', name: 'Executive Suite Beach Front', bed: '1 giường King', capacity: '2 người lớn', price: 4600000 }
    ],
    reviews: [
      { userName: 'Thu Trang', rating: 5, comment: 'Không gian biển Non Nước tuyệt đẹp!' }
    ]
  },
  {
    id: 'htl_dn_02',
    name: 'Khách Sạn Sông Hàn Riverside',
    destination: 'Đà Nẵng',
    city: 'Đà Nẵng',
    address: '18 Bạch Đằng, Hải Châu, Đà Nẵng',
    shortAddress: 'Da Nang',
    type: 'hotel',
    stars: 4,
    pricePerNight: 1200000,
    availableRooms: 20,
    rating: 8.8,
    ratingText: 'Rất tốt',
    reviewsCount: 820,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
    images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800'],
    tags: ['Gần Cầu Rồng', 'Sky Bar', 'Bể bơi sân thượng'],
    amenities: ['Bữa sáng miễn phí', 'Sky Bar', 'Hồ bơi ngoài trời', 'Điều hòa', 'Wifi miễn phí'],
    description: 'Khách sạn view sông Hàn thơ mộng, đối diện trực tiếp cầu Rồng và cầu quay sông Hàn huyền thoại.',
    featured: false,
    roomsAvailable: [
      { id: 'r_dn_3', name: 'Superior River View', bed: '1 giường King', capacity: '2 người lớn', price: 1200000 }
    ],
    reviews: [
      { userName: 'Minh Quân', rating: 4.8, comment: 'Ngắm cầu rồng phun lửa từ ban công rất rõ.' }
    ]
  },
  {
    id: 'htl_intercon_dn',
    name: 'InterContinental Danang Sun Peninsula Resort',
    destination: 'Đà Nẵng',
    city: 'Đà Nẵng',
    address: 'Bán đảo Sơn Trà, Đà Nẵng',
    shortAddress: 'Da Nang',
    type: 'resort',
    stars: 5,
    pricePerNight: 8900000,
    availableRooms: 8,
    rating: 9.8,
    ratingText: 'Kiệt tác nghỉ dưỡng',
    reviewsCount: 2300,
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800',
    images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'],
    tags: ['Bãi biển riêng tư', 'Kiến trúc Bill Bensley', 'Nhà hàng Michelin'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Bãi biển riêng', 'Spa cao cấp', 'Cáp treo riêng biệt', 'Điều hòa'],
    description: 'Khu nghỉ dưỡng sang trọng hàng đầu thế giới do kiến trúc sư Bill Bensley thiết kế nép mình trên bán đảo Sơn Trà.',
    featured: true,
    roomsAvailable: [
      { id: 'r_ic_1', name: 'Classic Terrace Room', bed: '1 giường King', capacity: '2 người lớn', price: 8900000 }
    ],
    reviews: [
      { userName: 'David Beckham', rating: 5, comment: 'Một trong những resort đẹp nhất hành tinh!' }
    ]
  },

  // ==================== PHÚ QUỐC ====================
  {
    id: 'htl_vinpearl_pq',
    name: 'Vinpearl Resort & Spa Phú Quốc',
    destination: 'Phú Quốc',
    city: 'Phú Quốc',
    address: 'Bãi Dài, Gành Dầu, TP. Phú Quốc',
    shortAddress: 'Phu Quoc',
    type: 'resort',
    stars: 5,
    pricePerNight: 3200000,
    availableRooms: 30,
    rating: 9.0,
    ratingText: 'Xuất sắc',
    reviewsCount: 1950,
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800',
    images: ['https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800'],
    tags: ['Bãi biển Bãi Dài', 'Vé vui chơi VinWonders', 'Buffet quốc tế'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Bãi biển riêng', 'Spa', 'Khu vui chơi trẻ em', 'Xe đưa đón sân bay'],
    description: 'Khu nghỉ dưỡng mang kiến trúc Indochine hoàng gia với bãi biển riêng Bãi Dài tuyệt đẹp và liền kề Grand World.',
    featured: true,
    roomsAvailable: [
      { id: 'r_pq_1', name: 'Deluxe Garden View Room', bed: '1 giường King hoặc 2 giường đơn', capacity: '2 người lớn', price: 3200000 },
      { id: 'r_pq_2', name: 'Villa 3 Bedroom Private Pool', bed: '3 giường King', capacity: '6 người lớn', price: 9800000 }
    ],
    reviews: [
      { userName: 'Hương Giang', rating: 5, comment: 'Gia đình mình có kỳ nghỉ hoàn hảo tại đây!' }
    ]
  },
  {
    id: 'htl_jw_marriott_pq',
    name: 'JW Marriott Phu Quoc Emerald Bay Resort',
    destination: 'Phú Quốc',
    city: 'Phú Quốc',
    address: 'Bãi Khem, An Thới, TP. Phú Quốc',
    shortAddress: 'Phu Quoc',
    type: 'resort',
    stars: 5,
    pricePerNight: 7500000,
    availableRooms: 12,
    rating: 9.7,
    ratingText: 'Xuất sắc',
    reviewsCount: 1780,
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
    images: ['https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800'],
    tags: ['Bãi Khem cát trắng', 'Hồ bơi hình vỏ sò', 'Chụp ảnh triệu view'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Bãi biển riêng', 'Spa Chanterelle', 'Điều hòa', 'Phòng gym'],
    description: 'Khu nghỉ dưỡng chủ đề trường đại học Lamarck huyền thoại bên bờ Bãi Khem - top bãi biển đẹp nhất hành tinh.',
    featured: true,
    roomsAvailable: [
      { id: 'r_jw_1', name: 'Emerald Bay View Room', bed: '1 giường King', capacity: '2 người lớn', price: 7500000 }
    ],
    reviews: [
      { userName: 'Tuấn Khang', rating: 5, comment: 'Đẹp đến từng chi tiết nhỏ nhất!' }
    ]
  },

  // ==================== NHA TRANG ====================
  {
    id: 'htl_amiana_nt',
    name: 'Amiana Resort Nha Trang',
    destination: 'Nha Trang',
    city: 'Nha Trang',
    address: 'Phạm Văn Đồng, Tổ 14, Đường Đệ, Vĩnh Hòa, Nha Trang',
    shortAddress: 'Nha Trang',
    type: 'resort',
    stars: 5,
    pricePerNight: 3850000,
    availableRooms: 14,
    rating: 9.3,
    ratingText: 'Xuất sắc',
    reviewsCount: 1400,
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800',
    images: ['https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800'],
    tags: ['Hồ bơi nước biển 2500m2', 'Bãi biển riêng cát trắng', 'Tắm bùn khoáng'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Bãi biển riêng', 'Tắm bùn khoáng', 'Spa cao cấp', 'Điều hòa'],
    description: 'Resort 5 sao nép mình bên vịnh biển Nha Trang yên ả với hồ bơi nước biển tự nhiên rộng tới 2.500m2.',
    featured: true,
    roomsAvailable: [
      { id: 'r_nt_1', name: 'Deluxe Ocean View Villa', bed: '1 giường King', capacity: '2 người lớn', price: 3850000 }
    ],
    reviews: [
      { userName: 'Hà My', rating: 5, comment: 'Hồ bơi nước biển và bãi san hô ngắm cá rất thích.' }
    ]
  },
  {
    id: 'htl_sheraton_nt',
    name: 'Sheraton Nha Trang Hotel & Spa',
    destination: 'Nha Trang',
    city: 'Nha Trang',
    address: '26-28 Trần Phú, Lộc Thọ, Nha Trang',
    shortAddress: 'Nha Trang',
    type: 'hotel',
    stars: 5,
    pricePerNight: 2400000,
    availableRooms: 22,
    rating: 8.9,
    ratingText: 'Tuyệt vời',
    reviewsCount: 1120,
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
    images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800'],
    tags: ['Mặt đường Trần Phú', 'Hồ bơi vô cực ngắm vịnh', 'Altitude Rooftop Bar'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi ngoài trời', 'Giáp biển', 'Shine Spa', 'Phòng gym', 'Wifi miễn phí'],
    description: 'Khách sạn 5 sao quốc tế ngay trung tâm đại lộ Trần Phú với 100% phòng hướng biển Nha Trang lộng gió.',
    featured: false,
    roomsAvailable: [
      { id: 'r_nt_2', name: 'Deluxe Ocean View', bed: '1 giường King hoặc 2 giường Twin', capacity: '2 người lớn', price: 2400000 }
    ],
    reviews: [
      { userName: 'Bảo Trâm', rating: 4.8, comment: 'Vị trí tuyệt vời, băng qua đường là tới bãi biển.' }
    ]
  },

  // ==================== ĐÀ LẠT ====================
  {
    id: 'htl_edensee_dl',
    name: 'Dalat Edensee Lake Resort & Spa',
    destination: 'Đà Lạt',
    city: 'Đà Lạt',
    address: 'Khu du lịch hồ Tuyền Lâm, Phường 4, Đà Lạt',
    shortAddress: 'Da Lat',
    type: 'resort',
    stars: 5,
    pricePerNight: 2890000,
    availableRooms: 16,
    rating: 9.1,
    ratingText: 'Xuất sắc',
    reviewsCount: 960,
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
    images: ['https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800'],
    tags: ['Bán đảo hồ Tuyền Lâm', 'Rừng thông nguyên sinh', 'Khí hậu se lạnh'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi nước ấm trong nhà', 'Chèo thuyền kayak', 'Sân tennis', 'Spa', 'Wifi miễn phí'],
    description: 'Làng châu Âu cổ tích ẩn hiện bên bờ hồ Tuyền Lâm phẳng lặng, bao quanh bởi rừng thông xanh mướt ngát hương.',
    featured: true,
    roomsAvailable: [
      { id: 'r_dl_1', name: 'Mimosa Superior Lake View', bed: '1 giường King', capacity: '2 người lớn', price: 2890000 }
    ],
    reviews: [
      { userName: 'Hoài Nam', rating: 5, comment: 'Không khí trong lành, sương sớm trên mặt hồ rất thơ.' }
    ]
  },
  {
    id: 'htl_colline_dl',
    name: 'Khách Sạn Colline Đà Lạt',
    destination: 'Đà Lạt',
    city: 'Đà Lạt',
    address: '10 Phan Bội Châu, Phường 2, Đà Lạt',
    shortAddress: 'Da Lat',
    type: 'hotel',
    stars: 4,
    pricePerNight: 1680000,
    availableRooms: 25,
    rating: 8.8,
    ratingText: 'Rất tốt',
    reviewsCount: 1350,
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
    images: ['https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800'],
    tags: ['Gần Chợ Đêm Đà Lạt', 'Kiến trúc gạch nung', 'Tọa độ check-in hot'],
    amenities: ['Bữa sáng miễn phí', 'Nhà hàng buffet', 'Phòng gym', 'Điều hòa', 'Wifi miễn phí'],
    description: 'Tòa nhà kiến trúc đương đại bằng gạch nung độc đáo ngay tại Dalat Center, chỉ 2 phút đi bộ tới Chợ Đêm.',
    featured: false,
    roomsAvailable: [
      { id: 'r_dl_2', name: 'Deluxe City View', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: 1680000 }
    ],
    reviews: [
      { userName: 'Phương Ly', rating: 4.8, comment: 'Ngay trung tâm đi chợ đêm siêu tiện, đồ ăn ngon.' }
    ]
  },

  // ==================== HÀ NỘI & TP.HCM & SA PA & HẠ LONG ====================
  {
    id: 'htl_hn_01',
    name: 'Khách Sạn Sofitel Legend Metropole Hà Nội',
    destination: 'Hà Nội',
    city: 'Hà Nội',
    address: '15 Ngô Quyền, Hoàn Kiếm, Hà Nội',
    shortAddress: 'Ha Noi',
    type: 'hotel',
    stars: 5,
    pricePerNight: 4200000,
    availableRooms: 6,
    rating: 9.8,
    ratingText: 'Kiệt tác di sản',
    reviewsCount: 2100,
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800',
    images: ['https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800'],
    tags: ['Kiến trúc Pháp cổ 1901', 'Hồ bơi nước nóng', 'Gần Hồ Gươm'],
    amenities: ['Kiến trúc Pháp cổ', 'Bể bơi nước nóng', 'Nhà hàng Pháp Le Beaulieu', 'Spa', 'Wifi miễn phí'],
    description: 'Khách sạn di sản huyền thoại từ năm 1901 tại trung tâm thủ đô Hà Nội, nơi đón tiếp các nguyên thủ quốc gia.',
    featured: true,
    roomsAvailable: [
      { id: 'r_hn_1', name: 'Luxury Historical Wing Room', bed: '1 giường King', capacity: '2 người lớn', price: 4200000 }
    ],
    reviews: [
      { userName: 'Văn Nam', rating: 5, comment: 'Đẳng cấp lịch sử lâu đời, dịch vụ hoàn hảo.' }
    ]
  },
  {
    id: 'htl_sg_01',
    name: 'Vinpearl Landmark 81 Autograph Collection',
    destination: 'TP. Hồ Chí Minh',
    city: 'TP. Hồ Chí Minh',
    address: '720A Điện Biên Phủ, Bình Thạnh, TP. Hồ Chí Minh',
    shortAddress: 'TP. HCM',
    type: 'hotel',
    stars: 5,
    pricePerNight: 3900000,
    availableRooms: 14,
    rating: 9.6,
    ratingText: 'Xuất sắc',
    reviewsCount: 1850,
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800',
    images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'],
    tags: ['Tòa tháp cao nhất VN', 'Hồ bơi vô cực chân mây', 'Sky Lounge tầng 71'],
    amenities: ['Khách sạn cao nhất VN', 'Bể bơi chân mây', 'Sky lounge tầng 71', 'Spa Akoya', 'Điều hòa'],
    description: 'Khách sạn cao nhất Việt Nam nằm trong tòa tháp Landmark 81 với tầm nhìn panorama trọn vẹn sông Sài Gòn.',
    featured: true,
    roomsAvailable: [
      { id: 'r_sg_1', name: 'Premier Panoramic View Room', bed: '1 giường King', capacity: '2 người lớn', price: 3900000 }
    ],
    reviews: [
      { userName: 'Khánh Linh', rating: 5, comment: 'Tầm nhìn bao trọn Sài Gòn lung linh về đêm.' }
    ]
  },
  {
    id: 'htl_sp_01',
    name: 'Sapa Jade Hill Resort & Spa',
    destination: 'Sa Pa',
    city: 'Sa Pa',
    address: 'Mường Hoa, Sa Pa, Lào Cai',
    shortAddress: 'Sa Pa',
    type: 'resort',
    stars: 4,
    pricePerNight: 1850000,
    availableRooms: 10,
    rating: 8.9,
    ratingText: 'Tuyệt vời',
    reviewsCount: 780,
    image: 'https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=800',
    images: ['https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=800'],
    tags: ['Thung lũng Mường Hoa', 'Săn mây bồng bềnh', 'Lò sưởi củi'],
    amenities: ['View thung lũng mây', 'Lò sưởi củi', 'Tắm lá thuốc Dao Đỏ', 'Bữa sáng miễn phí', 'Wifi miễn phí'],
    description: 'Khu biệt thự nghỉ dưỡng mộc mạc nép mình bên thung lũng Mường Hoa, nơi mây bồng bềnh tràn vào tận hiên nhà.',
    featured: false,
    roomsAvailable: [
      { id: 'r_sp_1', name: 'Bungalow Thung Lũng Mây', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: 1850000 }
    ],
    reviews: [
      { userName: 'Hải Yến', rating: 4.7, comment: 'Sáng thức dậy mây tràn vào tận cửa sổ bungalow.' }
    ]
  },
  {
    id: 'htl_hl_01',
    name: 'Hạ Long Heritage Grand Cruise',
    destination: 'Hạ Long',
    city: 'Hạ Long',
    address: 'Cảng tàu khách quốc tế Tuần Châu, Hạ Long',
    shortAddress: 'Ha Long',
    type: 'resort',
    stars: 5,
    pricePerNight: 3500000,
    availableRooms: 8,
    rating: 9.5,
    ratingText: 'Xuất sắc',
    reviewsCount: 920,
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800',
    images: ['https://images.unsplash.com/photo-1528127269322-539801943592?w=800'],
    tags: ['Du thuyền 5 sao', 'Vịnh Hạ Long & Lan Hạ', 'Tiệc BBQ hải sản'],
    amenities: ['Cabin 5 sao có ban công', 'Chèo kayak', 'Tiệc rượu hoàng hôn', 'Buffet hải sản', 'Bể bơi mini'],
    description: 'Du thuyền sang trọng đưa du khách khám phá vẻ đẹp kỳ vĩ của di sản thế giới Vịnh Hạ Long và Vịnh Lan Hạ.',
    featured: true,
    roomsAvailable: [
      { id: 'r_hl_1', name: 'Junior Suite Private Balcony', bed: '1 giường King', capacity: '2 người lớn', price: 3500000 }
    ],
    reviews: [
      { userName: 'Đức Anh', rating: 5, comment: 'Phòng sang trọng, hải sản tươi ngon tuyệt vời.' }
    ]
  }
];

const restaurants = [
  {
    id: 'res_dn_01',
    name: 'Nhà Hàng Bếp Vy - Đặc Sản Xứ Quảng',
    city: 'Đà Nẵng',
    address: '124 Hoàng Diệu, Hải Châu, Đà Nẵng',
    cuisineType: 'Ẩm thực Miền Trung',
    averageCostPerPerson: 120000,
    rating: 4.8,
    images: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800'],
    specialties: ['Bánh tráng cuốn thịt heo Đại Lộc', 'Mì Quảng ếch', 'Chả bò']
  },
  {
    id: 'res_hl_01',
    name: 'Hải Sản Biển Ngọc Hạ Long',
    city: 'Hạ Long',
    address: 'Đường bao biển Bãi Cháy, Hạ Long',
    cuisineType: 'Hải sản tươi sống',
    averageCostPerPerson: 350000,
    rating: 4.9,
    images: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800'],
    specialties: ['Chả mực giã tay', 'Cù kỳ hấp sả', 'Sá sùng xào tỏi']
  },
  {
    id: 'res_sp_01',
    name: 'Nhà Hàng Thắng Cố A Quỳnh Sa Pa',
    city: 'Sa Pa',
    address: '15 Thạch Sơn, Sa Pa, Lào Cai',
    cuisineType: 'Ẩm thực Tây Bắc',
    averageCostPerPerson: 220000,
    rating: 4.6,
    images: ['https://images.unsplash.com/photo-1544025162-d76694265947?w=800'],
    specialties: ['Thắng cố ngựa Mường Khương', 'Lẩu cá tầm', 'Gà đen nướng mật ong']
  }
];

const destinations = [
  {
    id: 'dest_vt',
    name: 'Vũng Tàu',
    province: 'Bà Rịa - Vũng Tàu',
    region: 'Miền Nam',
    rating: 4.85,
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
    description: 'Thành phố biển sôi động gần TP.HCM với Bãi Trước, Bãi Sau thoai thoải, tượng Chúa Kitô Vua và hải sản tươi sống.',
    popularAttractions: ['Bãi Sau', 'Bãi Trước', 'Tượng Chúa Kitô Vua', 'Mũi Nghinh Phong', 'Ngọn Hải Đăng'],
    bestSeason: 'Quanh năm',
    estimatedCost: 2200000,
    tags: ['Biển gần TP.HCM', 'Nghỉ dưỡng cuối tuần', 'Hải sản tươi ngon', 'Check-in hot']
  },
  {
    id: 'dest_pq',
    name: 'Đảo Ngọc Phú Quốc',
    province: 'Kiên Giang',
    region: 'Miền Nam',
    rating: 4.95,
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800',
    description: 'Thiên đường biển đảo nhiệt đới với Bãi Sao, Bãi Khem cát trắng mịn như kem và tổ hợp giải trí Grand World không ngủ.',
    popularAttractions: ['Bãi Khem', 'Bãi Sao', 'Cáp treo Hòn Thơm', 'Grand World', 'VinWonders'],
    bestSeason: 'Tháng 10 - Tháng 5',
    estimatedCost: 4800000,
    tags: ['Biển đảo', 'Lặn ngắm san hô', 'Resort 5 sao', 'Hoàng hôn triệu view']
  },
  {
    id: 'dest_dl',
    name: 'Đà Lạt - Thành Phố Mộng Mơ',
    province: 'Lâm Đồng',
    region: 'Tây Nguyên',
    rating: 4.9,
    imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800',
    description: 'Cao nguyên ngàn hoa quanh năm mát lạnh, đồi thông bạt ngàn, hồ Tuyền Lâm phẳng lặng và chợ đêm nhộn nhịp.',
    popularAttractions: ['Hồ Tuyền Lâm', 'Đỉnh Langbiang', 'Chợ Đêm Đà Lạt', 'Thung lũng Tình Yêu', 'Đồi chè Cầu Đất'],
    bestSeason: 'Tháng 11 - Tháng 4',
    estimatedCost: 2900000,
    tags: ['Khí hậu se lạnh', 'Săn mây', 'Hoa dã quỳ', 'Cà phê view đồi']
  },
  {
    id: 'dest_dn',
    name: 'Đà Nẵng - Hội An',
    province: 'Đà Nẵng',
    region: 'Miền Trung',
    rating: 4.9,
    imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
    description: 'Thành phố đáng sống với biển Mỹ Khê xanh ngắt, Cầu Vàng Bà Nà Hills và phố cổ Hội An rực rỡ lồng đèn.',
    popularAttractions: ['Bà Nà Hills', 'Bán đảo Sơn Trà', 'Cầu Rồng', 'Phố Cổ Hội An', 'Biển Mỹ Khê'],
    bestSeason: 'Tháng 2 - Tháng 8',
    estimatedCost: 3500000,
    tags: ['Biển', 'Di sản văn hóa', 'Nghỉ dưỡng', 'Check-in hot']
  },
  {
    id: 'dest_hl',
    name: 'Vịnh Hạ Long',
    province: 'Quảng Ninh',
    region: 'Miền Bắc',
    rating: 4.95,
    imageUrl: 'https://images.unsplash.com/photo-1528127269322-539801943592?w=800',
    description: 'Kỳ quan thiên nhiên thế giới UNESCO với hàng ngàn đảo đá vôi kỳ vĩ và trải nghiệm du thuyền cao cấp.',
    popularAttractions: ['Hang Sửng Sốt', 'Đảo Ti Tốp', 'Vịnh Lan Hạ', 'Làng chài Cửa Vạn', 'Động Thiên Cung'],
    bestSeason: 'Tháng 4 - Tháng 10',
    estimatedCost: 4200000,
    tags: ['Kỳ quan thế giới', 'Du thuyền 5 sao', 'Chèo Kayak']
  },
  {
    id: 'dest_sp',
    name: 'Sa Pa - Fansipan',
    province: 'Lào Cai',
    region: 'Tây Bắc',
    rating: 4.8,
    imageUrl: 'https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=800',
    description: 'Thị xã trong sương mờ ảo, nóc nhà Đông Dương Fansipan hùng vĩ cùng bản sắc ruộng bậc thang kỳ ảo.',
    popularAttractions: ['Đỉnh Fansipan 3.143m', 'Bản Cát Cát', 'Đèo Ô Quy Hồ', 'Thung lũng Mường Hoa', 'Cổng Trời'],
    bestSeason: 'Tháng 9 - Tháng 11 & Tháng 12 - Tháng 2',
    estimatedCost: 2800000,
    tags: ['Săn mây', 'Núi non', 'Văn hóa bản địa', 'Check-in tuyết']
  },
  {
    id: 'dest_pq',
    name: 'Đảo Ngọc Phú Quốc',
    province: 'Kiên Giang',
    region: 'Miền Nam',
    rating: 4.85,
    imageUrl: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=800',
    description: 'Thiên đường nghỉ dưỡng nhiệt đới với bãi Sao cát trắng mịn, ngắm hoàng hôn Sunset Sanato và VinWonders.',
    popularAttractions: ['Bãi Sao', 'Cáp treo Hòn Thơm', 'Grand World', 'Lặn ngắm san hô An Thới'],
    bestSeason: 'Tháng 11 - Tháng 4',
    estimatedCost: 4900000,
    tags: ['Bãi biển riêng', 'Hoàng hôn', 'Hải sản', 'Resort cao cấp']
  },
  {
    id: 'dest_dl',
    name: 'Đà Lạt - Thành Phố Ngàn Hoa',
    province: 'Lâm Đồng',
    region: 'Tây Nguyên',
    rating: 4.75,
    imageUrl: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=800',
    description: 'Khí hậu se lạnh quanh năm, rừng thông thơ mộng, hồ Tuyền Lâm và hàng trăm quán cà phê sống ảo cực chất.',
    popularAttractions: ['Hồ Xuân Hương', 'Đồi Chè Cầu Đất', 'Hồ Tuyền Lâm', 'Thung Lũng Tình Yêu'],
    bestSeason: 'Quanh năm',
    estimatedCost: 2500000,
    tags: ['Se lạnh', 'Cà phê sống ảo', 'Săn mây', 'Ngàn hoa']
  }
];

// ==============================================================================
// 1. CRUD KHÁCH SẠN (HOTELS) - HỖ TRỢ LỌC GIÁ, ĐÁNH GIÁ, THÀNH PHỐ
// Hỗ trợ truy vấn trực tiếp CSDL MongoDB (catalog_db) kèm In-Memory Fallback
// ==============================================================================

// 1.1 READ LIST (Lấy danh sách Khách sạn có lọc đa tiêu chí)
app.get('/catalog/hotels', async (req, res) => {
  const { city, destination, type, stars, minStars, minPrice, maxPrice, minRating, q, sortBy, amenities, all, scope } = req.query;
  const includeAll = all === 'true' || scope === 'admin';
  const targetLocation = destination || city;

  // 1.1.A. Truy vấn trực tiếp từ CSDL MongoDB nếu đã kết nối
  if (isMongoConnected && mongoDb) {
    try {
      const query = includeAll ? {} : { isActive: { $ne: false } };
      if (targetLocation && targetLocation !== 'Tất cả' && targetLocation.trim() !== '') {
        const loc = targetLocation.trim();
        query.$or = [
          { city: { $regex: loc, $options: 'i' } },
          { destination: { $regex: loc, $options: 'i' } },
          { address: { $regex: loc, $options: 'i' } }
        ];
      }
      if (type) {
        const types = String(type).split(',').map(t => t.trim());
        query.type = { $in: types };
      }
      if (stars) {
        const starList = String(stars).split(',').map(s => Number(s.trim()));
        query.stars = { $in: starList };
      }
      if (minStars) {
        query.stars = { ...(query.stars || {}), $gte: Number(minStars) };
      }
      if (minPrice || maxPrice) {
        query.pricePerNight = {};
        if (minPrice) query.pricePerNight.$gte = Number(minPrice);
        if (maxPrice) query.pricePerNight.$lte = Number(maxPrice);
      }
      if (minRating) {
        query.rating = { $gte: Number(minRating) };
      }
      if (q) {
        query.$or = [
          { name: { $regex: q, $options: 'i' } },
          { address: { $regex: q, $options: 'i' } },
          { amenities: { $elemMatch: { $regex: q, $options: 'i' } } }
        ];
      }

      let sortObj = {};
      if (sortBy === 'price_asc') sortObj.pricePerNight = 1;
      else if (sortBy === 'price_desc') sortObj.pricePerNight = -1;
      else if (sortBy === 'stars_desc') sortObj.stars = -1;
      else if (sortBy === 'rating_desc') sortObj.rating = -1;

      const rawHotels = await mongoDb.collection('hotels').find(query).sort(sortObj).toArray();
      const normalizedData = rawHotels.map(h => ({
        id: h.id,
        name: h.name,
        city: h.city || h.destination || 'Việt Nam',
        destination: h.destination || h.city || 'Việt Nam',
        address: h.address,
        shortAddress: h.shortAddress || h.city || 'Việt Nam',
        type: h.type || 'hotel',
        stars: h.stars || 4,
        rating: h.rating || 8.5,
        ratingText: h.ratingText || (h.rating >= 9 ? 'Xuất sắc' : h.rating >= 8.5 ? 'Rất tốt' : 'Tuyệt vời'),
        reviewsCount: h.reviewsCount || 350,
        pricePerNight: h.pricePerNight,
        image: h.image || (h.images && h.images[0]) || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
        images: h.images || [h.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'],
        tags: h.tags || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi tốc độ cao'],
        amenities: h.amenities || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi miễn phí', 'Hồ bơi ngoài trời'],
        description: h.description || `Khách sạn nghỉ dưỡng cao cấp tại ${h.city}.`,
        featured: Boolean(h.featured),
        isActive: h.isActive !== false,
        availableRooms: h.availableRooms ?? 10,
        roomsAvailable: h.roomsAvailable || [
          { id: `${h.id}_r1`, name: 'Phòng Deluxe Hướng Biển / Phố', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: h.pricePerNight },
          { id: `${h.id}_r2`, name: 'Phòng Suite Sang Trọng', bed: '1 giường King siêu rộng', capacity: '2 người lớn + 1 trẻ em', price: Math.round(h.pricePerNight * 1.5) }
        ],
        reviews: h.reviews || []
      }));

      return res.json({
        success: true,
        source: 'MongoDB (catalog_db)',
        count: normalizedData.length,
        total: await mongoDb.collection('hotels').countDocuments(),
        filters: { city: targetLocation, type, stars, minPrice, maxPrice, minRating, q, sortBy, amenities },
        data: normalizedData
      });
    } catch (mErr) {
      console.warn('⚠️ [Catalog Service] MongoDB query error, falling back to in-memory:', mErr.message);
    }
  }

  // 1.1.B. In-Memory Fallback khi chưa kết nối MongoDB
  let results = includeAll ? [...hotels] : hotels.filter(h => h.isActive !== false);

  // 1. Lọc theo thành phố hoặc địa điểm (city / destination)
  if (targetLocation && targetLocation !== 'Tất cả' && targetLocation.trim() !== '') {
    const locKeyword = targetLocation.toLowerCase().trim();
    results = results.filter(h => 
      (h.city && h.city.toLowerCase().includes(locKeyword)) ||
      (h.destination && h.destination.toLowerCase().includes(locKeyword)) ||
      (h.address && h.address.toLowerCase().includes(locKeyword))
    );
  }

  // 2. Lọc theo loại hình chỗ ở (type: hotel, resort, apartment, villa)
  if (type) {
    const types = String(type).split(',').map(t => t.trim().toLowerCase());
    results = results.filter(h => types.includes((h.type || 'hotel').toLowerCase()));
  }

  // 3. Lọc theo số sao
  if (stars) {
    const starList = String(stars).split(',').map(s => Number(s.trim()));
    results = results.filter(h => starList.includes(h.stars));
  }
  if (minStars) {
    results = results.filter(h => h.stars >= Number(minStars));
  }

  // 4. Lọc theo khoảng giá
  if (minPrice) {
    results = results.filter(h => h.pricePerNight >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter(h => h.pricePerNight <= Number(maxPrice));
  }

  // 5. Lọc theo điểm đánh giá trung bình
  if (minRating) {
    results = results.filter(h => (h.rating || 5) >= Number(minRating));
  }

  // 6. Lọc theo tiện ích (amenities)
  if (amenities) {
    const reqAmenities = String(amenities).split(',').map(a => a.trim().toLowerCase());
    results = results.filter(h => {
      const hotelAmenities = (h.amenities || []).map(a => a.toLowerCase());
      return reqAmenities.every(reqA => hotelAmenities.some(ha => ha.includes(reqA)));
    });
  }

  // 7. Tìm kiếm từ khóa theo tên, địa chỉ hoặc tiện ích
  if (q) {
    const keyword = q.toLowerCase();
    results = results.filter(h => 
      h.name.toLowerCase().includes(keyword) ||
      h.address.toLowerCase().includes(keyword) ||
      (h.amenities && h.amenities.some(a => a.toLowerCase().includes(keyword)))
    );
  }

  // 8. Sắp xếp kết quả
  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.pricePerNight - b.pricePerNight);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.pricePerNight - a.pricePerNight);
  } else if (sortBy === 'stars_desc') {
    results.sort((a, b) => b.stars - a.stars);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }

  // Chuẩn hóa dữ liệu trả về cho Frontend
  const normalizedData = results.map(h => ({
    id: h.id,
    name: h.name,
    city: h.city || h.destination || 'Việt Nam',
    destination: h.destination || h.city || 'Việt Nam',
    address: h.address,
    shortAddress: h.shortAddress || h.city || 'Việt Nam',
    type: h.type || 'hotel',
    stars: h.stars || 4,
    rating: h.rating || 8.5,
    ratingText: h.ratingText || (h.rating >= 9 ? 'Xuất sắc' : h.rating >= 8.5 ? 'Rất tốt' : 'Tuyệt vời'),
    reviewsCount: h.reviewsCount || (h.reviews ? h.reviews.length * 50 + 120 : 350),
    pricePerNight: h.pricePerNight,
    image: h.image || (h.images && h.images[0]) || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    images: h.images || [h.image || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800'],
    tags: h.tags || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi tốc độ cao'],
    amenities: h.amenities || ['Bữa sáng miễn phí', 'Điều hòa', 'Wifi miễn phí', 'Hồ bơi ngoài trời'],
    description: h.description || `Khách sạn nghỉ dưỡng cao cấp tại ${h.city}.`,
    featured: Boolean(h.featured),
    isActive: h.isActive !== false,
    availableRooms: h.availableRooms ?? 10,
    roomsAvailable: h.roomsAvailable || [
      { id: `${h.id}_r1`, name: 'Phòng Deluxe Hướng Biển / Phố', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: h.pricePerNight },
      { id: `${h.id}_r2`, name: 'Phòng Suite Sang Trọng', bed: '1 giường King siêu rộng', capacity: '2 người lớn + 1 trẻ em', price: Math.round(h.pricePerNight * 1.5) }
    ],
    reviews: h.reviews || []
  }));

  res.json({
    success: true,
    source: 'In-Memory Fallback',
    count: normalizedData.length,
    total: hotels.length,
    filters: { city: targetLocation, type, stars, minPrice, maxPrice, minRating, q, sortBy, amenities },
    data: normalizedData
  });
});

// 1.2 READ SINGLE (Lấy chi tiết 1 Khách sạn)
app.get('/catalog/hotels/:id', async (req, res) => {
  if (isMongoConnected && mongoDb) {
    try {
      const dbHotel = await mongoDb.collection('hotels').findOne({ id: req.params.id });
      if (dbHotel) return res.json({ success: true, source: 'MongoDB (catalog_db)', data: dbHotel });
    } catch (e) {}
  }

  const hotel = hotels.find(h => h.id === req.params.id);
  if (!hotel) return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn' });
  res.json({ success: true, source: 'In-Memory Fallback', data: hotel });
});

// 1.3 CREATE (Thêm Khách sạn mới)
app.post('/catalog/hotels', async (req, res) => {
  const {
    name,
    city,
    address,
    pricePerNight,
    stars = 4,
    type = 'hotel',
    availableRooms = 10,
    amenities = [],
    images = [],
    image = '',
    description = '',
    featured = false,
    isActive = true
  } = req.body;

  if (!name || !city || !pricePerNight) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đủ tên, thành phố và giá phòng' });
  }

  const primaryImage = image || (Array.isArray(images) && images[0]) || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800';
  const gallery = Array.isArray(images) && images.length > 0 ? images.filter(Boolean) : [primaryImage];

  const newHotel = {
    id: `htl_${Date.now()}`,
    name: name.trim(),
    city: city.trim(),
    destination: city.trim(),
    address: (address || `${city}, Việt Nam`).trim(),
    type,
    stars: Number(stars) || 4,
    pricePerNight: Number(pricePerNight) || 0,
    availableRooms: Number(availableRooms) || 10,
    rating: Number(req.body.rating) || 4.9,
    image: primaryImage,
    images: gallery,
    amenities: Array.isArray(amenities) ? amenities : ['Wifi miễn phí', 'Điều hoà', 'Bữa sáng miễn phí'],
    description: description || `Cơ sở lưu trú chất lượng tại ${city}.`,
    featured: Boolean(featured),
    isActive: isActive !== false,
    reviews: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('hotels').insertOne({ ...newHotel });
    } catch (e) {
      console.warn('⚠️ [Catalog Service] MongoDB insert hotel error:', e.message);
    }
  }

  hotels.unshift(newHotel);
  res.status(201).json({ success: true, message: 'Thêm khách sạn / resort vào hệ thống thành công!', data: newHotel });
});

// 1.4 UPDATE (Cập nhật thông tin Khách sạn)
app.put('/catalog/hotels/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body, updatedAt: new Date().toISOString() };
  delete updateData._id;
  delete updateData.id;

  if (updateData.pricePerNight !== undefined) updateData.pricePerNight = Number(updateData.pricePerNight) || 0;
  if (updateData.stars !== undefined) updateData.stars = Number(updateData.stars) || 4;
  if (updateData.availableRooms !== undefined) updateData.availableRooms = Math.max(0, Number(updateData.availableRooms) || 0);
  if (updateData.city && !updateData.destination) updateData.destination = updateData.city;
  if (updateData.image && (!Array.isArray(updateData.images) || updateData.images.length === 0)) {
    updateData.images = [updateData.image];
  }

  const index = hotels.findIndex(h => h.id === id);
  if (index !== -1) {
    hotels[index] = { ...hotels[index], ...updateData, id: hotels[index].id };
  }

  let updated = index !== -1 ? hotels[index] : null;
  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('hotels').updateOne({ id }, { $set: updateData });
      const dbUpdated = await mongoDb.collection('hotels').findOne({ id });
      if (dbUpdated) updated = dbUpdated;
    } catch (e) {}
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn để cập nhật' });
  }

  res.json({ success: true, message: 'Cập nhật thông tin khách sạn thành công!', data: updated });
});

// 1.5 DELETE (Xóa Khách sạn)
app.delete('/catalog/hotels/:id', async (req, res) => {
  const { id } = req.params;
  const index = hotels.findIndex(h => h.id === id);
  let removedName = '';
  let deletedCount = 0;

  if (index !== -1) {
    const removed = hotels.splice(index, 1);
    removedName = removed[0].name;
    deletedCount = 1;
  }

  if (isMongoConnected && mongoDb) {
    try {
      const delRes = await mongoDb.collection('hotels').deleteOne({ id });
      deletedCount = Math.max(deletedCount, delRes.deletedCount || 0);
    } catch (e) {}
  }

  if (deletedCount === 0) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn để xóa' });
  }

  res.json({ success: true, message: `Đã xóa khách sạn ${removedName || id} khỏi hệ thống`, deletedId: id });
});

// ==============================================================================
// 2. CRUD ĐỊA ĐIỂM DU LỊCH (DESTINATIONS) - HỖ TRỢ LỌC VÙNG MIỀN, ĐÁNH GIÁ, GIÁ
// Hỗ trợ truy vấn trực tiếp CSDL MongoDB (catalog_db) kèm In-Memory Fallback
// ==============================================================================

// 2.1 READ LIST (Lấy danh sách Địa điểm du lịch)
app.get('/catalog/destinations', async (req, res) => {
  const { region, province, tag, minRating, maxCost, q, all, scope } = req.query;
  const includeAll = all === 'true' || scope === 'admin';

  // 2.1.A. Truy vấn trực tiếp từ MongoDB nếu có kết nối
  if (isMongoConnected && mongoDb) {
    try {
      const query = includeAll ? {} : { isActive: { $ne: false } };
      if (region && region !== 'Tất cả') {
        query.region = { $regex: region, $options: 'i' };
      }
      if (province) {
        query.province = { $regex: province, $options: 'i' };
      }
      if (tag) {
        query.tags = { $elemMatch: { $regex: tag, $options: 'i' } };
      }
      if (minRating) {
        query.rating = { $gte: Number(minRating) };
      }
      if (maxCost) {
        query.estimatedCost = { $lte: Number(maxCost) };
      }
      if (q) {
        query.$or = [
          { name: { $regex: q, $options: 'i' } },
          { description: { $regex: q, $options: 'i' } },
          { province: { $regex: q, $options: 'i' } },
          { popularAttractions: { $elemMatch: { $regex: q, $options: 'i' } } }
        ];
      }

      const dbDestinations = await mongoDb.collection('destinations').find(query).toArray();
      const sanitizedDestinations = dbDestinations.map(d => ({
        ...d,
        popularAttractions: Array.isArray(d.popularAttractions) ? d.popularAttractions : [],
        tags: Array.isArray(d.tags) ? d.tags : []
      }));
      const totalCount = await mongoDb.collection('destinations').countDocuments();
      return res.json({
        success: true,
        source: 'MongoDB (catalog_db)',
        count: sanitizedDestinations.length,
        total: totalCount,
        filters: { region, province, tag, minRating, maxCost, q },
        data: sanitizedDestinations
      });
    } catch (mErr) {
      console.warn('⚠️ [Catalog Service] MongoDB query error, falling back to in-memory:', mErr.message);
    }
  }

  // 2.1.B. In-Memory Fallback
  let results = includeAll ? [...destinations] : destinations.filter(d => d.isActive !== false);

  if (region && region !== 'Tất cả') {
    results = results.filter(d => d.region.toLowerCase().includes(region.toLowerCase()));
  }
  if (province) {
    results = results.filter(d => d.province.toLowerCase().includes(province.toLowerCase()));
  }
  if (tag) {
    results = results.filter(d => d.tags && d.tags.some(t => t.toLowerCase().includes(tag.toLowerCase())));
  }
  if (minRating) {
    results = results.filter(d => d.rating >= Number(minRating));
  }
  if (maxCost) {
    results = results.filter(d => d.estimatedCost <= Number(maxCost));
  }
  if (q) {
    const kw = q.toLowerCase();
    results = results.filter(d => 
      d.name.toLowerCase().includes(kw) ||
      d.description.toLowerCase().includes(kw) ||
      d.province.toLowerCase().includes(kw) ||
      d.popularAttractions.some(a => a.toLowerCase().includes(kw))
    );
  }

  res.json({
    success: true,
    source: 'In-Memory Fallback',
    count: results.length,
    total: destinations.length,
    filters: { region, province, tag, minRating, maxCost, q },
    data: results
  });
});

// 2.2 READ SINGLE (Lấy chi tiết 1 Địa điểm)
app.get('/catalog/destinations/:id', async (req, res) => {
  if (isMongoConnected && mongoDb) {
    try {
      const dest = await mongoDb.collection('destinations').findOne({ id: req.params.id });
      if (dest) return res.json({ success: true, source: 'MongoDB (catalog_db)', data: dest });
    } catch (e) {}
  }

  const dest = destinations.find(d => d.id === req.params.id);
  if (!dest) return res.status(404).json({ success: false, message: 'Không tìm thấy địa điểm du lịch' });
  res.json({ success: true, source: 'In-Memory Fallback', data: dest });
});

// 2.3 CREATE (Thêm Địa điểm du lịch mới)
app.post('/catalog/destinations', async (req, res) => {
  const {
    name,
    province,
    region = 'Miền Trung',
    description,
    popularAttractions = [],
    estimatedCost = 3000000,
    bestSeason = 'Quanh năm',
    rating = 4.9,
    imageUrl,
    tags = [],
    isActive = true
  } = req.body;

  if (!name || !province) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đủ tên và tỉnh/thành của điểm đến' });
  }

  const newDest = {
    id: `dest_${Date.now()}`,
    name: name.trim(),
    province: province.trim(),
    region,
    rating: Number(rating) || 4.9,
    imageUrl: imageUrl || 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=800',
    description: description || `Khám phá vẻ đẹp kỳ thú tại ${name}`,
    popularAttractions: Array.isArray(popularAttractions) ? popularAttractions : ['Điểm tham quan trung tâm'],
    bestSeason: bestSeason || 'Quanh năm',
    estimatedCost: Number(estimatedCost) || 0,
    tags: Array.isArray(tags) ? tags : ['Du lịch', 'Khám phá'],
    isActive: isActive !== false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('destinations').insertOne({ ...newDest });
    } catch (e) {
      console.warn('⚠️ [Catalog Service] MongoDB insert destination error:', e.message);
    }
  }

  destinations.unshift(newDest);
  res.status(201).json({ success: true, message: 'Thêm địa điểm du lịch thành công!', data: newDest });
});

// 2.4 UPDATE (Cập nhật Địa điểm du lịch)
app.put('/catalog/destinations/:id', async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body, updatedAt: new Date().toISOString() };
  delete updateData._id;
  delete updateData.id;

  if (updateData.estimatedCost !== undefined) updateData.estimatedCost = Number(updateData.estimatedCost) || 0;
  if (updateData.rating !== undefined) updateData.rating = Number(updateData.rating) || 4.9;

  const index = destinations.findIndex(d => d.id === id);
  if (index !== -1) {
    destinations[index] = { ...destinations[index], ...updateData, id: destinations[index].id };
  }

  let updated = index !== -1 ? destinations[index] : null;
  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('destinations').updateOne({ id }, { $set: updateData });
      const dbUpdated = await mongoDb.collection('destinations').findOne({ id });
      if (dbUpdated) updated = dbUpdated;
    } catch (e) {}
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy địa điểm du lịch để cập nhật' });
  }

  res.json({ success: true, message: 'Cập nhật địa điểm du lịch thành công!', data: updated });
});

// 2.5 DELETE (Xóa Địa điểm du lịch)
app.delete('/catalog/destinations/:id', async (req, res) => {
  const { id } = req.params;
  const index = destinations.findIndex(d => d.id === id);
  let removedName = '';
  let deletedCount = 0;

  if (index !== -1) {
    const removed = destinations.splice(index, 1);
    removedName = removed[0].name;
    deletedCount = 1;
  }

  if (isMongoConnected && mongoDb) {
    try {
      const delRes = await mongoDb.collection('destinations').deleteOne({ id });
      deletedCount = Math.max(deletedCount, delRes.deletedCount || 0);
    } catch (e) {}
  }

  if (deletedCount === 0) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy địa điểm du lịch để xóa' });
  }

  res.json({ success: true, message: `Đã xóa địa điểm ${removedName || id}`, deletedId: id });
});

// ==============================================================================
// 3. CRUD NHÀ HÀNG (RESTAURANTS) - HỖ TRỢ LỌC GIÁ, ĐÁNH GIÁ, ẨM THỰC
// ==============================================================================

// 3.1 READ LIST (Lấy danh sách Nhà hàng)
app.get('/catalog/restaurants', (req, res) => {
  const { city, cuisineType, maxCost, minRating, q } = req.query;
  let results = [...restaurants];

  if (city && city !== 'Tất cả') {
    results = results.filter(r => r.city.toLowerCase().includes(city.toLowerCase()));
  }
  if (cuisineType) {
    results = results.filter(r => r.cuisineType.toLowerCase().includes(cuisineType.toLowerCase()));
  }
  if (maxCost) {
    results = results.filter(r => r.averageCostPerPerson <= Number(maxCost));
  }
  if (minRating) {
    results = results.filter(r => (r.rating || 4.5) >= Number(minRating));
  }
  if (q) {
    const kw = q.toLowerCase();
    results = results.filter(r => 
      r.name.toLowerCase().includes(kw) ||
      r.specialties.some(s => s.toLowerCase().includes(kw))
    );
  }

  res.json({
    success: true,
    count: results.length,
    total: restaurants.length,
    filters: { city, cuisineType, maxCost, minRating, q },
    data: results
  });
});

// 3.2 READ SINGLE (Lấy chi tiết 1 Nhà hàng)
app.get('/catalog/restaurants/:id', (req, res) => {
  const resItem = restaurants.find(r => r.id === req.params.id);
  if (!resItem) return res.status(404).json({ success: false, message: 'Không tìm thấy nhà hàng' });
  res.json({ success: true, data: resItem });
});

// 3.3 CREATE (Thêm Nhà hàng mới)
app.post('/catalog/restaurants', (req, res) => {
  const { name, city, address, cuisineType, averageCostPerPerson, specialties = [] } = req.body;

  if (!name || !city) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đủ tên và thành phố của nhà hàng' });
  }

  const newRestaurant = {
    id: `res_${Date.now()}`,
    name,
    city,
    address: address || `${city}, Việt Nam`,
    cuisineType: cuisineType || 'Đặc sản địa phương',
    averageCostPerPerson: Number(averageCostPerPerson || 150000),
    rating: 4.8,
    images: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800'],
    specialties: Array.isArray(specialties) ? specialties : ['Đặc sản vùng miền']
  };

  restaurants.unshift(newRestaurant);
  res.status(201).json({ success: true, message: 'Đăng tải nhà hàng thành công!', data: newRestaurant });
});

// 3.4 UPDATE (Cập nhật Nhà hàng)
app.put('/catalog/restaurants/:id', (req, res) => {
  const index = restaurants.findIndex(r => r.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy nhà hàng để cập nhật' });
  }

  restaurants[index] = {
    ...restaurants[index],
    ...req.body,
    id: restaurants[index].id
  };

  res.json({ success: true, message: 'Cập nhật thông tin nhà hàng thành công!', data: restaurants[index] });
});

// 3.5 DELETE (Xóa Nhà hàng)
app.delete('/catalog/restaurants/:id', (req, res) => {
  const index = restaurants.findIndex(r => r.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy nhà hàng để xóa' });
  }

  const removed = restaurants.splice(index, 1);
  res.json({ success: true, message: `Đã xóa nhà hàng ${removed[0].name}`, deletedId: req.params.id });
});

// ==============================================================================
// 3.6 TOUR PACKAGES API (Quản lý Tour Du Lịch Việt Nam chuẩn SOA - MongoDB + Fallback)
// ==============================================================================

function toVietnameseSlug(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function buildTourFilterQuery(idParam) {
  const numId = Number(idParam);
  const orConditions = [{ code: idParam }, { slug: idParam }, { id: idParam }];
  if (!Number.isNaN(numId) && String(numId) === String(idParam)) {
    orConditions.push({ id: numId });
  }
  return { $or: orConditions };
}

function matchTourInMemory(t, idParam) {
  const numId = Number(idParam);
  return (
    t.id === idParam ||
    (!Number.isNaN(numId) && t.id === numId) ||
    t.code === idParam ||
    t.slug === idParam
  );
}

const handleGetTours = async (req, res) => {
  const {
    location,
    destination,
    departure,
    departDate,
    date,
    category,
    region,
    search,
    minPrice,
    maxPrice,
    tier,
    transport,
    esg,
    lei,
    featured,
    sortBy,
    all,
    scope
  } = req.query;

  const includeAll = all === 'true' || scope === 'admin';
  let sourceTours = [...tours];

  try {
    if (isMongoConnected && mongoDb) {
      const dbTours = await mongoDb.collection('tours').find({}).toArray();
      if (Array.isArray(dbTours)) {
        sourceTours = dbTours;
      }
    }
  } catch (err) {
    console.warn('⚠️ [Catalog Service] Lỗi truy vấn MongoDB tours, dùng in-memory fallback:', err.message);
  }

  let results = includeAll ? [...sourceTours] : sourceTours.filter(t => t.isActive !== false);

  // 1. Lọc điểm khởi hành
  if (departure && departure !== 'all' && departure !== 'Tất cả') {
    const depKey = departure.trim().toLowerCase();
    results = results.filter(t => t.departure && t.departure.toLowerCase().includes(depKey));
  }

  // 2. Lọc điểm đến / vị trí
  const destFilter = destination || location;
  if (destFilter && destFilter !== 'all' && destFilter !== 'Tất cả') {
    const destKey = destFilter.trim().toLowerCase();
    results = results.filter(t =>
      (t.destination && t.destination.toLowerCase().includes(destKey)) ||
      (t.location && t.location.toLowerCase().includes(destKey)) ||
      (t.title && t.title.toLowerCase().includes(destKey))
    );
  }

  // 3. Lọc theo vùng miền Việt Nam
  if (region && region !== 'all' && region !== 'Tất cả') {
    const regKey = region.trim().toLowerCase();
    results = results.filter(t => t.region && t.region.toLowerCase() === regKey);
  }

  // 4. Lọc ngày đi / ngày khởi hành
  const dateFilter = departDate || date;
  if (dateFilter) {
    let targetDay = dateFilter;
    if (dateFilter.includes('/')) {
      const parts = dateFilter.split('/');
      if (parts.length === 3) {
        targetDay = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      } else if (parts.length === 2) {
        targetDay = `${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    results = results.filter(t => {
      if (!t.departureDates || !Array.isArray(t.departureDates)) return true;
      return t.departureDates.some(d => d.includes(targetDay) || targetDay.includes(d));
    });
  }

  // 5. Lọc dòng tour (tier: Tiết kiệm, Tiêu chuẩn, Cao cấp...)
  if (tier && tier !== 'all') {
    results = results.filter(t => t.tier && t.tier.toLowerCase() === tier.toLowerCase());
  }

  // 6. Lọc phương tiện (transport: Xe, Máy bay...)
  if (transport && transport !== 'all') {
    results = results.filter(t => t.transport && t.transport.toLowerCase().includes(transport.toLowerCase()));
  }

  // 7. Lọc ESG & LEI
  if (esg === 'true' || esg === '1') {
    results = results.filter(t => (t.esg || 0) >= 70);
  }
  if (lei === 'true' || lei === '1') {
    results = results.filter(t => (t.lei || 0) >= 70);
  }

  // 8. Lọc danh mục
  if (category) {
    results = results.filter(t => t.category && t.category.toLowerCase() === category.toLowerCase());
  }

  // 9. Từ khóa tìm kiếm tự do
  if (search) {
    const s = search.toLowerCase();
    results = results.filter(t =>
      (t.title && t.title.toLowerCase().includes(s)) ||
      (t.location && t.location.toLowerCase().includes(s)) ||
      (t.destination && t.destination.toLowerCase().includes(s)) ||
      (t.code && t.code.toLowerCase().includes(s)) ||
      (t.region && t.region.toLowerCase().includes(s))
    );
  }

  // 10. Lọc giá
  if (minPrice) {
    results = results.filter(t => t.price >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter(t => t.price <= Number(maxPrice));
  }

  // 11. Tour nổi bật
  if (featured === 'true') {
    results = results.filter(t => t.featured === true);
  }

  // 12. Sắp xếp
  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } else if (sortBy === 'newest') {
    results.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  } else if (sortBy === 'date_asc' || !sortBy) {
    results.sort((a, b) => {
      const firstA = a.departureDates && a.departureDates[0] ? new Date(a.departureDates[0]).getTime() : 0;
      const firstB = b.departureDates && b.departureDates[0] ? new Date(b.departureDates[0]).getTime() : 0;
      return firstA - firstB;
    });
  }

  res.json({
    success: true,
    totalPrograms: results.length,
    scheduledDeparturesCount: results.reduce((acc, curr) => acc + (curr.departureDates ? curr.departureDates.length : 1), 0),
    count: results.length,
    data: results
  });
};

const handleGetTourById = async (req, res) => {
  const { id } = req.params;
  try {
    if (isMongoConnected && mongoDb) {
      const dbTour = await mongoDb.collection('tours').findOne(buildTourFilterQuery(id));
      if (dbTour) return res.json({ success: true, data: dbTour });
    }
  } catch (err) {}

  const tour = tours.find(t => matchTourInMemory(t, id));
  if (!tour) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tour du lịch' });
  }
  res.json({ success: true, data: tour });
};

const handleCreateTour = async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập tên tour du lịch' });
  }

  const primaryImage =
    req.body.image ||
    (Array.isArray(req.body.images) && req.body.images[0]) ||
    'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80';

  const galleryImages = Array.isArray(req.body.images) && req.body.images.length > 0
    ? req.body.images.filter(Boolean)
    : [primaryImage];

  const newId = req.body.id ? Number(req.body.id) || req.body.id : Date.now();
  const newTour = {
    id: newId,
    code: (req.body.code || `NDVN${String(Date.now()).slice(-4)}`).trim().toUpperCase(),
    title,
    slug: req.body.slug || toVietnameseSlug(title) || `tour-${newId}`,
    location: (req.body.location || req.body.destination || 'Việt Nam').trim(),
    destination: (req.body.destination || req.body.location || 'Việt Nam').trim(),
    region: req.body.region || 'Miền Bắc',
    category: req.body.category || 'Khám phá Việt Nam',
    price: Number(req.body.price) || 0,
    originalPrice: Number(req.body.originalPrice) || 0,
    duration: req.body.duration || '3 ngày 2 đêm',
    tier: req.body.tier || 'Tiêu chuẩn',
    transport: req.body.transport || 'Xe',
    esg: Number(req.body.esg) || 85,
    lei: Number(req.body.lei) || 80,
    rating: Number(req.body.rating) || 4.9,
    reviewsCount: Number(req.body.reviewsCount) || 120,
    image: primaryImage,
    images: galleryImages,
    featured: req.body.featured !== false,
    isActive: req.body.isActive !== false,
    availableSeats: Number(req.body.availableSeats) >= 0 ? Number(req.body.availableSeats) : 15,
    departure: req.body.departure || 'TP. Hồ Chí Minh',
    departureDates: Array.isArray(req.body.departureDates) && req.body.departureDates.length > 0
      ? req.body.departureDates
      : ['2026-12-15', '2026-12-22', '2027-01-05'],
    description: req.body.description || 'Hành trình khám phá vẻ đẹp thiên nhiên và văn hóa đặc sắc Việt Nam.',
    highlights: Array.isArray(req.body.highlights) && req.body.highlights.length > 0
      ? req.body.highlights
      : ['Khách sạn tiêu chuẩn chất lượng', 'Hướng dẫn viên bản địa tận tâm', 'Ẩm thực đặc sản vùng miền'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  tours.unshift(newTour);

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('tours').insertOne({ ...newTour });
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Lưu tour vào MongoDB lỗi:', err.message);
    }
  }

  res.status(201).json({ success: true, message: 'Đã thêm tour du lịch Việt Nam thành công', data: newTour });
};

const handleUpdateTour = async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body, updatedAt: new Date().toISOString() };
  delete updateData._id;

  if (updateData.title && !updateData.slug) {
    updateData.slug = toVietnameseSlug(updateData.title);
  }
  if (updateData.price !== undefined) updateData.price = Number(updateData.price) || 0;
  if (updateData.originalPrice !== undefined) updateData.originalPrice = Number(updateData.originalPrice) || 0;
  if (updateData.availableSeats !== undefined) updateData.availableSeats = Math.max(0, Number(updateData.availableSeats) || 0);
  if (updateData.image && (!Array.isArray(updateData.images) || updateData.images.length === 0)) {
    updateData.images = [updateData.image];
  }

  const idx = tours.findIndex(t => matchTourInMemory(t, id));
  if (idx !== -1) {
    tours[idx] = { ...tours[idx], ...updateData, id: tours[idx].id };
  }

  let updated = idx !== -1 ? tours[idx] : null;
  if (isMongoConnected && mongoDb) {
    try {
      const filter = buildTourFilterQuery(id);
      await mongoDb.collection('tours').updateOne(filter, { $set: updateData });
      const dbUpdated = await mongoDb.collection('tours').findOne(filter);
      if (dbUpdated) updated = dbUpdated;
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Cập nhật MongoDB tour lỗi:', err.message);
    }
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tour du lịch để cập nhật' });
  }

  res.json({ success: true, message: 'Cập nhật tour du lịch thành công', data: updated });
};

const handleDeleteTour = async (req, res) => {
  const { id } = req.params;
  const beforeLen = tours.length;
  tours = tours.filter(t => !matchTourInMemory(t, id));
  let deletedCount = beforeLen - tours.length;

  if (isMongoConnected && mongoDb) {
    try {
      const delRes = await mongoDb.collection('tours').deleteOne(buildTourFilterQuery(id));
      deletedCount = Math.max(deletedCount, delRes.deletedCount || 0);
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Xóa tour trong MongoDB lỗi:', err.message);
    }
  }

  if (deletedCount === 0) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tour du lịch để xóa' });
  }

  res.json({ success: true, message: 'Đã xóa tour du lịch thành công', deletedId: id });
};

app.get('/catalog/tours', handleGetTours);
app.get('/tours', handleGetTours);
app.get('/catalog/tours/:id', handleGetTourById);
app.get('/tours/:id', handleGetTourById);
app.post('/catalog/tours', handleCreateTour);
app.post('/tours', handleCreateTour);
app.put('/catalog/tours/:id', handleUpdateTour);
app.put('/tours/:id', handleUpdateTour);
app.delete('/catalog/tours/:id', handleDeleteTour);
app.delete('/tours/:id', handleDeleteTour);

// ==============================================================================
// 3.4. COMBO TIẾT KIỆM (VÉ MÁY BAY / XE + KHÁCH SẠN / RESORT)
// ==============================================================================

const handleGetCombos = async (req, res) => {
  const { departure, destination, location, comboType, stars, minPrice, maxPrice, vehicle, search, sortBy, all, scope } = req.query;
  const includeAll = all === 'true' || scope === 'admin';
  let sourceCombos = [...combos];

  try {
    if (isMongoConnected && mongoDb) {
      const dbCombos = await mongoDb.collection('combos').find({}).toArray();
      if (Array.isArray(dbCombos)) {
        sourceCombos = dbCombos;
      }
    }
  } catch (err) {
    console.warn('⚠️ [Catalog Service] Lỗi truy vấn MongoDB combos, dùng in-memory fallback:', err.message);
  }

  let results = includeAll ? [...sourceCombos] : sourceCombos.filter(c => c.isActive !== false);

  if (departure && departure !== 'all' && departure !== 'Tất cả') {
    const dep = departure.toLowerCase().trim();
    results = results.filter(c => c.departure && c.departure.toLowerCase().includes(dep));
  }

  const destFilter = destination || location;
  if (destFilter && destFilter !== 'all' && destFilter !== 'Tất cả' && destFilter !== 'Tất cả điểm đến') {
    const dest = destFilter.toLowerCase().trim();
    results = results.filter(c =>
      (c.destination && c.destination.toLowerCase().includes(dest)) ||
      (c.location && c.location.toLowerCase().includes(dest)) ||
      (c.title && c.title.toLowerCase().includes(dest))
    );
  }

  if (comboType && comboType !== 'all' && comboType !== 'Tất cả') {
    results = results.filter(c => c.comboType && c.comboType.toLowerCase().includes(comboType.toLowerCase()));
  }

  if (stars && stars !== 'all') {
    results = results.filter(c => Number(c.hotelStars) >= Number(stars));
  }

  if (vehicle && vehicle !== 'all') {
    results = results.filter(c => c.vehicle && c.vehicle.toLowerCase() === vehicle.toLowerCase());
  }

  if (minPrice) {
    results = results.filter(c => c.price >= Number(minPrice));
  }
  if (maxPrice) {
    results = results.filter(c => c.price <= Number(maxPrice));
  }

  if (search) {
    const s = search.toLowerCase();
    results = results.filter(c =>
      c.title.toLowerCase().includes(s) ||
      c.destination.toLowerCase().includes(s) ||
      c.hotel.toLowerCase().includes(s) ||
      c.code.toLowerCase().includes(s)
    );
  }

  if (sortBy === 'price_asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'savings_desc') {
    results.sort((a, b) => b.savings - a.savings);
  } else if (sortBy === 'rating_desc') {
    results.sort((a, b) => b.rating - a.rating);
  }

  res.json({
    success: true,
    count: results.length,
    data: results
  });
};

const handleGetComboById = async (req, res) => {
  const { id } = req.params;
  try {
    if (isMongoConnected && mongoDb) {
      const dbCombo = await mongoDb.collection('combos').findOne(buildTourFilterQuery(id));
      if (dbCombo) return res.json({ success: true, data: dbCombo });
    }
  } catch (err) {}

  const combo = combos.find(c => c.id === Number(id) || c.code === id || c.slug === id);
  if (!combo) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy gói combo tiết kiệm' });
  }
  res.json({ success: true, data: combo });
};

const handleCreateCombo = async (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề gói combo' });
  }

  const price = Number(req.body.price) || 0;
  const originalPrice = Number(req.body.originalPrice) || 0;
  const savings = originalPrice > price ? originalPrice - price : (Number(req.body.savings) || 0);
  const discountPercent = originalPrice > price && originalPrice > 0
    ? Math.round((savings / originalPrice) * 100)
    : (Number(req.body.discountPercent) || 0);

  const primaryImage = req.body.image || (Array.isArray(req.body.images) && req.body.images[0]) || 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';
  const gallery = Array.isArray(req.body.images) && req.body.images.length > 0 ? req.body.images.filter(Boolean) : [primaryImage];

  const newId = req.body.id ? Number(req.body.id) || req.body.id : Date.now();
  const newCombo = {
    id: newId,
    code: (req.body.code || `CB-VN-${String(Date.now()).slice(-4)}`).trim().toUpperCase(),
    title,
    slug: req.body.slug || toVietnameseSlug(title) || `combo-${newId}`,
    departure: req.body.departure || 'TP. Hồ Chí Minh',
    destination: req.body.destination || req.body.location || 'Phú Quốc',
    location: req.body.location || req.body.destination || 'Phú Quốc',
    duration: req.body.duration || '3 ngày 2 đêm',
    hotel: req.body.hotel || 'Khách sạn / Resort 5 sao',
    hotelStars: Number(req.body.hotelStars) || 5,
    vehicle: req.body.vehicle || 'Máy bay',
    airline: req.body.airline || null,
    comboType: req.body.comboType || 'Máy bay + Khách sạn',
    originalPrice,
    price,
    discountPercent,
    savings,
    rating: Number(req.body.rating) || 4.9,
    reviewsCount: Number(req.body.reviewsCount) || 120,
    image: primaryImage,
    images: gallery,
    roomType: req.body.roomType || 'Phòng Deluxe Tiêu chuẩn',
    inclusions: Array.isArray(req.body.inclusions) ? req.body.inclusions : [],
    tags: Array.isArray(req.body.tags) ? req.body.tags : ['Combo Tiết Kiệm'],
    featured: req.body.featured !== false,
    isActive: req.body.isActive !== false,
    availableSeats: Number(req.body.availableSeats) >= 0 ? Number(req.body.availableSeats) : 16,
    validDates: req.body.validDates || 'Khởi hành hàng ngày',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  combos.unshift(newCombo);

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('combos').insertOne({ ...newCombo });
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Lưu combo vào MongoDB lỗi:', err.message);
    }
  }

  res.status(201).json({ success: true, message: 'Đã thêm gói combo thành công', data: newCombo });
};

const handleUpdateCombo = async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body, updatedAt: new Date().toISOString() };
  delete updateData._id;

  if (updateData.title && !updateData.slug) {
    updateData.slug = toVietnameseSlug(updateData.title);
  }
  if (updateData.price !== undefined) updateData.price = Number(updateData.price) || 0;
  if (updateData.originalPrice !== undefined) updateData.originalPrice = Number(updateData.originalPrice) || 0;
  if (updateData.hotelStars !== undefined) updateData.hotelStars = Number(updateData.hotelStars) || 5;
  if (updateData.originalPrice > updateData.price) {
    updateData.savings = updateData.originalPrice - updateData.price;
    updateData.discountPercent = Math.round((updateData.savings / updateData.originalPrice) * 100);
  }
  if (updateData.image && (!Array.isArray(updateData.images) || updateData.images.length === 0)) {
    updateData.images = [updateData.image];
  }

  const idx = combos.findIndex(c => matchTourInMemory(c, id));
  if (idx !== -1) {
    combos[idx] = { ...combos[idx], ...updateData, id: combos[idx].id };
  }

  let updated = idx !== -1 ? combos[idx] : null;
  if (isMongoConnected && mongoDb) {
    try {
      const filter = buildTourFilterQuery(id);
      await mongoDb.collection('combos').updateOne(filter, { $set: updateData });
      const dbUpdated = await mongoDb.collection('combos').findOne(filter);
      if (dbUpdated) updated = dbUpdated;
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Cập nhật MongoDB combo lỗi:', err.message);
    }
  }

  if (!updated) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy gói combo để cập nhật' });
  }

  res.json({ success: true, message: 'Cập nhật gói combo thành công', data: updated });
};

const handleDeleteCombo = async (req, res) => {
  const { id } = req.params;
  const beforeLen = combos.length;
  combos = combos.filter(c => !matchTourInMemory(c, id));
  let deletedCount = beforeLen - combos.length;

  if (isMongoConnected && mongoDb) {
    try {
      const delRes = await mongoDb.collection('combos').deleteOne(buildTourFilterQuery(id));
      deletedCount = Math.max(deletedCount, delRes.deletedCount || 0);
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Xóa combo trong MongoDB lỗi:', err.message);
    }
  }

  if (deletedCount === 0) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy gói combo để xóa' });
  }

  res.json({ success: true, message: 'Đã xóa gói combo thành công', deletedId: id });
};

app.get('/catalog/combos', handleGetCombos);
app.get('/combos', handleGetCombos);
app.get('/catalog/combos/:id', handleGetComboById);
app.get('/combos/:id', handleGetComboById);
app.post('/catalog/combos', handleCreateCombo);
app.post('/combos', handleCreateCombo);
app.put('/catalog/combos/:id', handleUpdateCombo);
app.put('/combos/:id', handleUpdateCombo);
app.delete('/catalog/combos/:id', handleDeleteCombo);
app.delete('/combos/:id', handleDeleteCombo);

// ==============================================================================
// 3.5 HERO PROMO BANNERS API (QUẢN LÝ BANNER ĐỘNG CHO TRANG CHỦ & ADMIN)
// ==============================================================================

const handleGetBanners = async (req, res) => {
  const includeAll = req.query.all === 'true' || req.query.scope === 'admin';
  try {
    if (isMongoConnected && mongoDb) {
      const query = includeAll ? {} : { isActive: { $ne: false } };
      const dbBanners = await mongoDb.collection('banners').find(query).sort({ sortOrder: 1 }).toArray();
      if (Array.isArray(dbBanners)) {
        return res.json({ success: true, count: dbBanners.length, data: dbBanners });
      }
    }
  } catch (err) {
    console.warn('⚠️ [Catalog Service] Lỗi truy vấn MongoDB banners, dùng in-memory fallback:', err.message);
  }
  const result = (includeAll ? banners : banners.filter(b => b.isActive !== false))
    .slice()
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  res.json({ success: true, count: result.length, data: result });
};

const handleGetBannerById = async (req, res) => {
  const { id } = req.params;
  try {
    if (isMongoConnected && mongoDb) {
      const item = await mongoDb.collection('banners').findOne({ id });
      if (item) return res.json({ success: true, data: item });
    }
  } catch (err) {}
  const fallback = banners.find(b => b.id === id);
  if (!fallback) return res.status(404).json({ success: false, message: 'Không tìm thấy banner' });
  res.json({ success: true, data: fallback });
};

const handleCreateBanner = async (req, res) => {
  const numericPrice = Number(req.body.price) || 0;
  const newBanner = {
    id: req.body.id || `banner-${Date.now()}`,
    title: req.body.title || 'Tour Khuyến Mãi Mới',
    subtitle: req.body.subtitle || 'Khám phá hành trình tuyệt vời',
    badge: req.body.badge || 'Ưu Đãi Đặc Biệt',
    badgeIcon: req.body.badgeIcon || 'fa-bolt',
    secondaryBadge: req.body.secondaryBadge || '',
    dealBadge: req.body.dealBadge || '',
    discountNote: req.body.discountNote || '',
    countdownSeconds: Number(req.body.countdownSeconds) || 0,
    accentTone: req.body.accentTone || 'amber',
    bgGradient: req.body.bgGradient || 'from-slate-900 via-amber-950 to-slate-900',
    price: numericPrice,
    priceDisplay: req.body.priceDisplay || (numericPrice ? `${numericPrice.toLocaleString('vi-VN')} ₫` : 'Liên hệ'),
    priceLabel: req.body.priceLabel || 'Giá trọn gói chỉ từ',
    originalPrice: Number(req.body.originalPrice) || 0,
    buttonText: req.body.buttonText || 'Khám phá ngay',
    hotline: req.body.hotline || '1800 646 888',
    image: req.body.image || 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1600&q=85',
    watermarkIcon: req.body.watermarkIcon || 'fa-plane',
    isActive: req.body.isActive !== false,
    sortOrder: (req.body.sortOrder !== undefined && req.body.sortOrder !== null && req.body.sortOrder !== '') ? Number(req.body.sortOrder) : (banners.length + 1),
    tourId: req.body.tourId || (req.body.tour ? req.body.tour.id : null),
    tour: req.body.tour || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  banners.push(newBanner);

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('banners').insertOne({ ...newBanner });
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Lưu banner vào MongoDB lỗi:', err.message);
    }
  }

  res.status(201).json({ success: true, message: 'Đã tạo banner quảng cáo thành công', data: newBanner });
};

const handleUpdateBanner = async (req, res) => {
  const { id } = req.params;
  const updateData = { ...req.body, updatedAt: new Date().toISOString() };
  delete updateData._id;

  const idx = banners.findIndex(b => b.id === id);
  if (idx !== -1) {
    banners[idx] = { ...banners[idx], ...updateData };
  }

  let updated = idx !== -1 ? banners[idx] : null;
  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('banners').updateOne({ id }, { $set: updateData }, { upsert: true });
      const dbUpdated = await mongoDb.collection('banners').findOne({ id });
      if (dbUpdated) updated = dbUpdated;
    } catch (err) {
      console.warn('⚠️ [Catalog Service] Cập nhật MongoDB banner lỗi:', err.message);
    }
  }

  res.json({ success: true, message: 'Cập nhật banner thành công', data: updated || updateData });
};

const handleDeleteBanner = async (req, res) => {
  const { id } = req.params;
  banners = banners.filter(b => b.id !== id);

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection('banners').deleteOne({ id });
    } catch (err) {}
  }
  res.json({ success: true, message: 'Đã xóa banner thành công' });
};

app.get('/catalog/banners', handleGetBanners);
app.get('/banners', handleGetBanners);
app.get('/catalog/banners/:id', handleGetBannerById);
app.get('/banners/:id', handleGetBannerById);
app.post('/catalog/banners', handleCreateBanner);
app.post('/banners', handleCreateBanner);
app.put('/catalog/banners/:id', handleUpdateBanner);
app.put('/banners/:id', handleUpdateBanner);
app.delete('/catalog/banners/:id', handleDeleteBanner);
app.delete('/banners/:id', handleDeleteBanner);

// ==============================================================================
// 4. HEALTH CHECK & ENTRY POINT
// ==============================================================================

app.get('/health', async (req, res) => {
  let dbHotelsCount = hotels.length;
  let dbDestinationsCount = destinations.length;
  let dbToursCount = tours.length;
  let dbCombosCount = combos.length;
  let dbBannersCount = banners.length;

  if (isMongoConnected && mongoDb) {
    try {
      dbHotelsCount = await mongoDb.collection('hotels').countDocuments();
      dbDestinationsCount = await mongoDb.collection('destinations').countDocuments();
      dbToursCount = await mongoDb.collection('tours').countDocuments();
      dbCombosCount = await mongoDb.collection('combos').countDocuments();
      dbBannersCount = await mongoDb.collection('banners').countDocuments();
    } catch (e) {}
  }

  res.json({
    status: 'UP',
    service: 'Catalog Service',
    database: isMongoConnected ? 'MongoDB 7 (catalog_db - Connected)' : 'In-Memory Fallback',
    isMongoConnected,
    collections: {
      hotelsCount: dbHotelsCount,
      destinationsCount: dbDestinationsCount,
      restaurantsCount: restaurants.length,
      toursCount: dbToursCount,
      combosCount: dbCombosCount,
      bannersCount: dbBannersCount
    },
    port: process.env.PORT || 5002,
    timestamp: new Date().toISOString()
  });
});

// Tự động khởi chạy HTTP Server khi chạy độc lập trong Container
const PORT = process.env.PORT || 5002;
const isMain = process.argv[1] && (process.argv[1].endsWith('catalog-service/index.js') || process.argv[1].endsWith('catalog-service\\index.js'));
if (isMain) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🏨 [Catalog Service] Microservice đang chạy độc lập tại http://0.0.0.0:${PORT}`);
  });
}

export default app;
