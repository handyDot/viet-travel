/**
 * Script khởi tạo và nạp dữ liệu mẫu cho MongoDB (catalog_db & itinerary_db)
 * Tự động chạy khi Container MongoDB khởi động lần đầu thông qua /docker-entrypoint-initdb.d
 */

// 1. Khởi tạo Catalog DB
db = db.getSiblingDB('catalog_db');

db.hotels.drop();
db.hotels.insertMany([
  {
    hotelId: "htl_imperial_vt",
    name: "Khách sạn The IMPERIAL Vũng Tàu",
    city: "Vũng Tàu",
    destination: "Vũng Tàu",
    address: "159 Thùy Vân, Bãi Sau, TP. Vũng Tàu",
    type: "hotel",
    stars: 5,
    rating: 8.5,
    ratingText: "Rất tốt",
    reviewsCount: 1420,
    pricePerNight: 3666667,
    availableRooms: 15,
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"],
    amenities: ["Bữa sáng miễn phí", "Hồ bơi ngoài trời", "Giáp biển", "Điều hòa", "Phòng gym", "Wifi miễn phí", "Bãi biển riêng", "Spa cao cấp"],
    description: "Khách sạn phong cách cổ điển hoàng gia châu Âu duy nhất tọa lạc ngay tại Bãi Sau, sở hữu bãi biển riêng và câu lạc bộ bãi biển đẳng cấp.",
    createdAt: new Date()
  },
  {
    hotelId: "htl_pullman_vt",
    name: "Pullman Vũng Tàu",
    city: "Vũng Tàu",
    destination: "Vũng Tàu",
    address: "15 Thi Sách, Thắng Tam, TP. Vũng Tàu",
    type: "hotel",
    stars: 5,
    rating: 8.8,
    ratingText: "Rất tốt",
    reviewsCount: 980,
    pricePerNight: 2450000,
    availableRooms: 20,
    images: ["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800"],
    amenities: ["Bữa sáng miễn phí", "Hồ bơi ngoài trời", "Trung tâm thể hình 24/7", "Điều hòa", "Nhà hàng quốc tế", "Wifi miễn phí"],
    description: "Trung tâm hội nghị và khách sạn 5 sao mang thương hiệu Accor quốc tế với kiến trúc mái vòm độc đáo.",
    createdAt: new Date()
  },
  {
    hotelId: "htl_marinabay_vt",
    name: "Marina Bay Vung Tau Resort & Spa",
    city: "Vũng Tàu",
    destination: "Vũng Tàu",
    address: "115 Trần Phú, Phường 5, TP. Vũng Tàu",
    type: "resort",
    stars: 5,
    rating: 9.1,
    ratingText: "Xuất sắc",
    reviewsCount: 1150,
    pricePerNight: 3120000,
    availableRooms: 10,
    images: ["https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800"],
    amenities: ["Bữa sáng miễn phí", "Hồ bơi ngoài trời", "Giáp biển", "Spa cao cấp", "Xe đưa đón", "Wifi miễn phí"],
    description: "Khu nghỉ dưỡng 5 sao nằm biệt lập bên bờ biển Sao Mai với hồ bơi vô cực sát biển ngắm hoàng hôn lãng mạn.",
    createdAt: new Date()
  },
  {
    hotelId: "htl_vias_vt",
    name: "Vias Hotel Vũng Tàu",
    city: "Vũng Tàu",
    destination: "Vũng Tàu",
    address: "179 Thùy Vân, Bãi Sau, TP. Vũng Tàu",
    type: "hotel",
    stars: 4,
    rating: 8.9,
    ratingText: "Tuyệt vời",
    reviewsCount: 860,
    pricePerNight: 1890000,
    availableRooms: 18,
    images: ["https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800"],
    amenities: ["Bữa sáng miễn phí", "Hồ bơi ngoài trời", "Giáp biển", "Sky Bar", "Điều hòa", "Wifi miễn phí"],
    description: "Khách sạn hiện đại đối diện bãi cát vàng Bãi Sau với Sky Bar và hồ bơi vô cực ngắm biển.",
    createdAt: new Date()
  },
  {
    hotelId: "htl_dn_01",
    name: "Danang Marriott Resort & Spa",
    city: "Đà Nẵng",
    address: "7 Trường Sa, Ngũ Hành Sơn, Đà Nẵng",
    stars: 5,
    pricePerNight: 2850000,
    availableRooms: 12,
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"],
    amenities: ["Bể bơi vô cực", "Bãi biển riêng", "Buffet sáng", "Spa"],
    reviews: [
      { userName: "Thu Trang", rating: 5, comment: "Không gian biển Non Nước tuyệt đẹp!" }
    ],
    createdAt: new Date()
  },
  {
    hotelId: "htl_dn_02",
    name: "Khách Sạn Sông Hàn Riverside",
    city: "Đà Nẵng",
    address: "18 Bạch Đằng, Hải Châu, Đà Nẵng",
    stars: 4,
    pricePerNight: 1200000,
    availableRooms: 20,
    images: ["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800"],
    amenities: ["Sky Bar", "Bể bơi sân thượng", "Gần Cầu Rồng"],
    reviews: [
      { userName: "Minh Quân", rating: 4.8, comment: "Ngắm cầu rồng phun lửa từ ban công rất rõ." }
    ],
    createdAt: new Date()
  },
  {
    hotelId: "htl_hl_01",
    name: "Hạ Long Heritage Grand Cruise",
    city: "Hạ Long",
    address: "Cảng tàu khách quốc tế Tuần Châu, Hạ Long",
    stars: 5,
    pricePerNight: 3500000,
    availableRooms: 8,
    images: ["https://images.unsplash.com/photo-1528127269322-539801943592?w=800"],
    amenities: ["Cabin 5 sao có ban công", "Chèo kayak", "Tiệc rượu hoàng hôn"],
    reviews: [
      { userName: "Đức Anh", rating: 5, comment: "Phòng sang trọng, hải sản tươi ngon tuyệt vời." }
    ],
    createdAt: new Date()
  },
  {
    hotelId: "htl_sp_01",
    name: "Sapa Jade Hill Resort & Spa",
    city: "Sa Pa",
    address: "Mường Hoa, Sa Pa, Lào Cai",
    stars: 4,
    pricePerNight: 1850000,
    availableRooms: 10,
    images: ["https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=800"],
    amenities: ["View thung lũng mây", "Lò sưởi củi", "Tắm lá thuốc Dao Đỏ"],
    reviews: [
      { userName: "Bảo Ngọc", rating: 4.9, comment: "Săn mây ngay tại ban công villa rất lãng mạn." }
    ],
    createdAt: new Date()
  }
]);

db.restaurants.drop();
db.restaurants.insertMany([
  {
    restaurantId: "res_dn_01",
    name: "Nhà Hàng Bếp Vy - Đặc Sản Xứ Quảng",
    city: "Đà Nẵng",
    address: "128 Nguyễn Tri Phương, Thanh Khê, Đà Nẵng",
    cuisineType: "Ẩm thực Miền Trung",
    averageCostPerPerson: 180000,
    specialties: ["Mì Quảng ếch", "Bánh tráng cuốn thịt heo", "Bê thui Cầu Mống"],
    images: ["https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800"],
    createdAt: new Date()
  },
  {
    restaurantId: "res_hl_01",
    name: "Hải Sản Biển Ngọc Hạ Long",
    city: "Hạ Long",
    address: "Khu đô thị Hùng Thắng, Bãi Cháy, Hạ Long",
    cuisineType: "Hải sản tươi sống",
    averageCostPerPerson: 350000,
    specialties: ["Chả mực giã tay", "Cù kỳ sốt me", "Sá sùng rang"],
    images: ["https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800"],
    createdAt: new Date()
  }
]);

db.destinations.drop();
db.destinations.insertMany([
  { name: "Đà Nẵng - Hội An", region: "Miền Trung", tags: ["Biển", "Di sản", "Ẩm thực"] },
  { name: "Vịnh Hạ Long", region: "Miền Bắc", tags: ["Kỳ quan thế giới", "Du thuyền"] },
  { name: "Sa Pa - Fansipan", region: "Tây Bắc", tags: ["Núi non", "Săn mây", "Bản làng"] }
]);

// 2. Khởi tạo Itinerary DB
db = db.getSiblingDB('itinerary_db');

db.itineraries.drop();
db.itineraries.insertOne({
  itineraryId: "itin_sample_001",
  userId: "usr_consumer_001",
  title: "Khám Phá Đà Nẵng - Hội An 3 Ngày 2 Đêm",
  destinationCity: "Đà Nẵng",
  durationDays: 3,
  budgetCategory: "medium",
  estimatedTotalCost: 6500000,
  currency: "VND",
  hotel: {
    id: "htl_dn_01",
    name: "Danang Marriott Resort & Spa",
    stars: 5,
    pricePerNight: 2850000
  },
  days: [
    {
      dayNumber: 1,
      theme: "Chào Đón Đà Nẵng & Biển Mỹ Khê",
      activities: [
        { timeSlot: "08:30 - 11:30", activityType: "CHECK_IN", description: "Nhận phòng tại Danang Marriott Resort & Spa" },
        { timeSlot: "12:00 - 13:30", activityType: "LUNCH", description: "Ăn trưa tại Nhà Hàng Bếp Vy" },
        { timeSlot: "15:00 - 18:00", activityType: "SIGHTSEEING", description: "Tắm biển và check-in Cầu Bàn Tay Vàng Bà Nà Hills" }
      ]
    },
    {
      dayNumber: 2,
      theme: "Phố Cổ Hội An Lung Linh Ánh Đèn Lồng",
      activities: [
        { timeSlot: "09:00 - 12:00", activityType: "CULTURE", description: "Khám phá Chùa Cầu và phố cổ Hội An" },
        { timeSlot: "15:00 - 17:30", activityType: "EXPERIENCE", description: "Đi thuyền thả đèn hoa đăng sông Hoài" }
      ]
    },
    {
      dayNumber: 3,
      theme: "Bán Đảo Sơn Trà & Mua Sắm Đặc Sản",
      activities: [
        { timeSlot: "08:00 - 11:00", activityType: "SIGHTSEEING", description: "Thăm Chùa Linh Ứng Bãi Bụt" },
        { timeSlot: "12:00 - 13:00", activityType: "CHECK_OUT", description: "Mua sắm tại Chợ Hàn và trả phòng" }
      ]
    }
  ],
  createdAt: new Date()
});

print("✅ [MongoDB Init] Đã khởi tạo thành công catalog_db và itinerary_db với dữ liệu mẫu.");

