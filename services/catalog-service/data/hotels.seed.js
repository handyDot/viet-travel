export default [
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
  },
  {
    id: 'htl_furama_dn',
    name: 'Furama Resort Đà Nẵng',
    destination: 'Đà Nẵng',
    city: 'Đà Nẵng',
    address: '103 - 105 Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng',
    shortAddress: 'Da Nang',
    type: 'resort',
    stars: 5,
    pricePerNight: 2650000,
    availableRooms: 18,
    rating: 9.3,
    ratingText: 'Xuất sắc',
    reviewsCount: 1640,
    image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80'
    ],
    tags: ['Sát biển Mỹ Khê', '3 hồ bơi vô cực', 'Buffet hải sản quốc tế'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi vô cực', 'Bãi biển riêng', 'Spa cao cấp', 'Đưa đón sân bay', 'Wifi miễn phí'],
    description: 'Khu nghỉ dưỡng ẩm thực di sản 5 sao hàng đầu tại bãi biển Mỹ Khê Đà Nẵng với kiến trúc Đông Dương tinh tế.',
    featured: true,
    roomsAvailable: [
      { id: 'r_furama_1', name: 'Phòng Superior Hướng Vườn', bed: '1 giường King hoặc 2 giường Twin', capacity: '2 người lớn', price: 2650000 },
      { id: 'r_furama_2', name: 'Phòng Lagoon Superior Hướng Hồ', bed: '1 giường King', capacity: '2 người lớn', price: 3450000 }
    ],
    reviews: [
      { userName: 'Thanh Hà', rating: 5, comment: 'Khu vườn nhiệt đới và hồ bơi lagoon rất đẹp, đồ ăn sáng xuất sắc.' }
    ]
  },
  {
    id: 'htl_flc_qn',
    name: 'FLC Luxury Resort Quy Nhơn',
    destination: 'Quy Nhơn',
    city: 'Quy Nhơn',
    address: 'Khu 4, Nhơn Lý - Bãi biển Cát Tiến, TP. Quy Nhơn, Bình Định',
    shortAddress: 'Quy Nhon',
    type: 'resort',
    stars: 5,
    pricePerNight: 2950000,
    availableRooms: 16,
    rating: 9.0,
    ratingText: 'Xuất sắc',
    reviewsCount: 890,
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'],
    tags: ['Villa hồ bơi riêng', 'Gần Kỳ Co - Eo Gió', 'Sân Golf 36 hố'],
    amenities: ['Bữa sáng miễn phí', 'Hồ bơi riêng', 'Bãi biển Nhơn Lý', 'Xe đưa đón sân bay', 'Wifi miễn phí'],
    description: 'Quần thể nghỉ dưỡng villa 5 sao ôm trọn bờ biển Nhơn Lý hoang sơ, cửa ngõ khám phá Kỳ Co - Eo Gió.',
    featured: true,
    roomsAvailable: [
      { id: 'r_qn_1', name: 'Villa Hướng Biển Kèm Hồ Bơi Riêng', bed: '1 giường King', capacity: '2 người lớn', price: 2950000 }
    ],
    reviews: [
      { userName: 'Minh Khoa', rating: 4.9, comment: 'Villa rộng, sát biển và rất tiện đi cano Kỳ Co.' }
    ]
  },
  {
    id: 'htl_silkpath_sp',
    name: 'Silk Path Grand Resort & Spa Sapa',
    destination: 'Sa Pa',
    city: 'Sa Pa',
    address: 'Đồi Quan 6, Tổ 10, Phường Sa Pa, Thị xã Sa Pa, Lào Cai',
    shortAddress: 'Sa Pa',
    type: 'resort',
    stars: 5,
    pricePerNight: 2950000,
    availableRooms: 16,
    rating: 9.4,
    ratingText: 'Xuất sắc',
    reviewsCount: 1120,
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=800&q=80'],
    tags: ['Bể bơi nước nóng', 'Kiến trúc Pháp cổ', 'View Hoàng Liên Sơn'],
    amenities: ['Bữa sáng miễn phí', 'Bể bơi nước nóng bốn mùa', 'Spa cao cấp', 'Vườn hồng cổ', 'Wifi miễn phí'],
    description: 'Khu nghỉ dưỡng 5 sao kiến trúc Đông Dương kiêu sa trên ngọn đồi riêng với tầm nhìn bao quát dãy Hoàng Liên Sơn.',
    featured: true,
    roomsAvailable: [
      { id: 'r_sp_grand_1', name: 'Phòng Classic Garden View ngắm dãy Hoàng Liên Sơn', bed: '1 giường đôi lớn', capacity: '2 người lớn', price: 2950000 }
    ],
    reviews: [
      { userName: 'Khánh Linh', rating: 5, comment: 'Vườn hồng và bể bơi nước nóng nhìn ra núi cực kỳ đáng tiền.' }
    ]
  }
];
