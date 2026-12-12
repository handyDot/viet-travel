import { normalizeVietnameseText } from '../utils.js';
import {
  AIRLINES,
  resolveAirportCode,
  getAirportMeta,
  formatDuration,
  calculateDynamicFlightPrice,
} from './flightPricing.js';

export function addDaysToIso(isoStr, days = 1) {
  const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  d.setUTCDate(d.getUTCDate() + Number(days || 0));
  return d.toISOString().split('T')[0];
}

export function extractNightsFromDuration(duration, fallback = 2) {
  const str = String(duration || '');
  const nightMatch = str.match(/(\d+)\s*đêm/i);
  if (nightMatch) return Math.max(1, Number(nightMatch[1]));
  const dayMatch = str.match(/(\d+)\s*ngày/i);
  if (dayMatch) return Math.max(1, Number(dayMatch[1]) - 1);
  return Math.max(1, Number(fallback) || 2);
}

function findComboHotel(combo, hotelsList = []) {
  if (!Array.isArray(hotelsList) || hotelsList.length === 0) return null;
  if (combo.hotelId) {
    const byId = hotelsList.find((h) => String(h.id) === String(combo.hotelId));
    if (byId) return byId;
  }
  const targetName = normalizeVietnameseText(combo.hotel || '');
  if (!targetName) return null;
  return (
    hotelsList.find((h) => {
      const hName = normalizeVietnameseText(h.name || '');
      return hName === targetName || hName.includes(targetName) || targetName.includes(hName);
    }) || null
  );
}

function findComboRoom(hotel, combo) {
  if (!hotel) return null;
  const rooms = Array.isArray(hotel.roomsAvailable) ? hotel.roomsAvailable : [];
  if (combo.roomId) {
    const byId = rooms.find((r) => String(r.id) === String(combo.roomId));
    if (byId) return byId;
  }
  const targetRoom = normalizeVietnameseText(combo.roomType || '');
  if (targetRoom && rooms.length > 0) {
    const byName = rooms.find((r) => {
      const rName = normalizeVietnameseText(r.name || '');
      return rName.includes(targetRoom) || targetRoom.includes(rName);
    });
    if (byName) return byName;
  }
  if (rooms.length > 0) return rooms[0];
  return {
    id: `${hotel.id}_r1`,
    name: combo.roomType || 'Phòng Tiêu chuẩn',
    price: Number(hotel.pricePerNight) || 0,
  };
}

function resolveAirlinePreference(combo) {
  if (combo.airlineCode && AIRLINES[String(combo.airlineCode).toUpperCase()]) {
    return String(combo.airlineCode).toUpperCase();
  }
  const norm = normalizeVietnameseText(combo.airline || '');
  if (!norm) return '';
  if (norm.includes('vietnam')) return 'VN';
  if (norm.includes('vietjet')) return 'VJ';
  if (norm.includes('vietravel')) return 'VU';
  if (norm.includes('sun phuquoc') || norm.includes('bamboo')) return 'SPA';
  return '';
}

function pickRepresentativeFlight(candidates, preferredAirlineCode, preferredSlots = ['morning', 'afternoon']) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const directPool = candidates.filter((f) => f.isDirect !== false);
  const pool = directPool.length > 0 ? directPool : candidates;

  const airlinePool = preferredAirlineCode
    ? pool.filter((f) => String(f.airlineCode || '').toUpperCase() === preferredAirlineCode)
    : pool;
  const scoped = airlinePool.length > 0 ? airlinePool : pool;

  for (const slot of preferredSlots) {
    const slotMatch = scoped.find((f) => f.timeSlot === slot);
    if (slotMatch) return slotMatch;
  }
  return [...scoped].sort((a, b) =>
    String(a.departureTime || '').localeCompare(String(b.departureTime || '')),
  )[0];
}

function summarizeFlight(flight, pricing, dateStr) {
  if (!flight || !pricing) return null;
  return {
    id: flight.id,
    flightNumber: flight.flightNumber,
    airline: flight.airline,
    airlineCode: flight.airlineCode,
    departureAirport: flight.departureAirport,
    departureCity: flight.departureCity,
    arrivalAirport: flight.arrivalAirport,
    arrivalCity: flight.arrivalCity,
    departureTime: flight.departureTime,
    arrivalTime: flight.arrivalTime,
    duration: flight.duration || formatDuration(flight.durationMinutes),
    cabinClass: flight.cabinClass,
    baggage: flight.baggage,
    isDirect: flight.isDirect !== false,
    availableSeats: flight.availableSeats,
    departDate: dateStr || null,
    price: pricing.price,
    pricingBreakdown: pricing.pricingBreakdown,
  };
}

/**
 * Tính giá động cho gói Combo từ dữ liệu thật trong DB:
 * - Phòng khách sạn từ collection `hotels` (`roomPricePerNight * nights / guestsPerRoom`)
 * - Vé máy bay khứ hồi từ collection `flights` (chiều đi theo `departDate`, chiều về theo `departDate + nights`)
 * - Cộng phụ thu gói vui chơi (`extraAddonPrice`) nếu có và áp dụng chiết khấu Combo.
 */
export function enrichComboWithDbPricing(combo, context = {}) {
  const {
    hotelsList = [],
    flightsList = [],
    departDate = null,
    guests = null,
  } = context;

  const nights = Math.max(
    1,
    Number(combo.nights) || extractNightsFromDuration(combo.duration, 2),
  );
  const guestsPerRoom = Math.max(1, Number(combo.guestsPerRoom) || 2);
  const requestedGuests = Math.max(1, Number(guests) || guestsPerRoom);

  const effectiveDepartDate =
    String(departDate || combo.departDate || '').match(/^\d{4}-\d{2}-\d{2}$/)?.[0] ||
    null;
  const effectiveReturnDate = effectiveDepartDate
    ? addDaysToIso(effectiveDepartDate, nights)
    : null;

  // 1. Lấy thông tin khách sạn & phòng từ DB `hotels`
  const matchedHotel = findComboHotel(combo, hotelsList);
  const matchedRoom = findComboRoom(matchedHotel, combo);
  const roomPricePerNight = Number(matchedRoom?.price ?? matchedHotel?.pricePerNight) || 0;
  const hotelTotalRoomCost = roomPricePerNight * nights;
  const hotelPricePerGuest =
    roomPricePerNight > 0
      ? Math.round(hotelTotalRoomCost / guestsPerRoom / 1000) * 1000
      : 0;

  // 2. Lấy thông tin vé máy bay khứ hồi từ DB `flights` (hệ thống chỉ hỗ trợ Combo vé máy bay + khách sạn)
  const originCode = resolveAirportCode(combo.originAirport || combo.departure);
  const destinationCode = resolveAirportCode(
    combo.destinationAirport || combo.destination || combo.location,
  );
  const preferredAirlineCode = resolveAirlinePreference(combo);

  const activeFlights = Array.isArray(flightsList)
    ? flightsList.filter((f) => f.isActive !== false)
    : [];

  let outboundFlight = null;
  let returnFlight = null;
  let outboundPricing = null;
  let returnPricing = null;

  if (activeFlights.length > 0) {
    if (combo.outboundFlightId) {
      outboundFlight =
        flightsList.find((f) => String(f.id) === String(combo.outboundFlightId)) ||
        null;
    }
    if (!outboundFlight && originCode && destinationCode && originCode !== destinationCode) {
      const outboundCandidates = activeFlights.filter(
        (f) =>
          String(f.departureAirport).toUpperCase() === originCode &&
          String(f.arrivalAirport).toUpperCase() === destinationCode,
      );
      outboundFlight = pickRepresentativeFlight(
        outboundCandidates,
        preferredAirlineCode,
        ['morning', 'afternoon'],
      );
    }

    if (combo.returnFlightId) {
      returnFlight =
        flightsList.find((f) => String(f.id) === String(combo.returnFlightId)) ||
        null;
    }
    if (!returnFlight && originCode && destinationCode && originCode !== destinationCode) {
      const returnCandidates = activeFlights.filter(
        (f) =>
          String(f.departureAirport).toUpperCase() === destinationCode &&
          String(f.arrivalAirport).toUpperCase() === originCode,
      );
      returnFlight = pickRepresentativeFlight(
        returnCandidates,
        outboundFlight?.airlineCode || preferredAirlineCode,
        ['afternoon', 'morning', 'night'],
      );
    }

    if (outboundFlight) {
      outboundPricing = calculateDynamicFlightPrice(outboundFlight, {
        departDate: effectiveDepartDate,
        adults: 1,
      });
    }
    if (returnFlight) {
      returnPricing = calculateDynamicFlightPrice(returnFlight, {
        departDate: effectiveReturnDate,
        adults: 1,
      });
    }
  }

  const outboundFlightPrice = outboundPricing ? outboundPricing.price : 0;
  const returnFlightPrice = returnPricing ? returnPricing.price : 0;

  let transportPricePerGuest = 0;
  if (outboundPricing && returnPricing) {
    transportPricePerGuest = outboundFlightPrice + returnFlightPrice;
  } else if (outboundPricing) {
    transportPricePerGuest = outboundFlightPrice * 2;
  }

  const extraAddonPerGuest = Math.max(0, Number(combo.extraAddonPrice) || 0);
  const hasDbLinks = Boolean(matchedHotel) || Boolean(outboundPricing);
  const useDynamicPricing = combo.useFixedPrice !== true && hasDbLinks;

  let originalPrice = Number(combo.originalPrice) || 0;
  let price = Number(combo.price) || 0;
  let discountPercent = Number(combo.comboDiscountPercent ?? combo.discountPercent) || 0;
  let savings = Number(combo.savings) || 0;

  if (useDynamicPricing) {
    const computedRetail =
      hotelPricePerGuest + transportPricePerGuest + extraAddonPerGuest;
    if (computedRetail > 0) {
      originalPrice = computedRetail;
      discountPercent = Math.min(70, Math.max(0, discountPercent || 22));
      savings =
        Math.round(((originalPrice * discountPercent) / 100) / 1000) * 1000;
      price = Math.max(490000, originalPrice - savings);
    }
  } else if (originalPrice > price && originalPrice > 0) {
    savings = originalPrice - price;
    discountPercent = Math.round((savings / originalPrice) * 100);
  }

  const inventoryCandidates = [
    combo.availableSeats,
    matchedHotel?.availableRooms,
    outboundFlight?.availableSeats,
    returnFlight?.availableSeats,
  ].filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  const availableSeats =
    inventoryCandidates.length > 0 ? Math.min(...inventoryCandidates) : 16;

  const airlineDisplay =
    combo.airline || outboundFlight?.airline || 'Vietnam Airlines';

  return {
    ...combo,
    vehicle: 'Máy bay',
    nights,
    guestsPerRoom,
    hotelId: matchedHotel?.id || combo.hotelId || null,
    hotel: matchedHotel?.name || combo.hotel,
    hotelStars: matchedHotel?.stars || combo.hotelStars || 5,
    roomId: matchedRoom?.id || combo.roomId || null,
    roomType: matchedRoom?.name || combo.roomType || 'Phòng Deluxe Tiêu chuẩn',
    originAirport: originCode || combo.originAirport || null,
    destinationAirport: destinationCode || combo.destinationAirport || null,
    outboundFlightId: outboundFlight?.id || combo.outboundFlightId || null,
    returnFlightId: returnFlight?.id || combo.returnFlightId || null,
    airline: airlineDisplay,
    airlineCode: outboundFlight?.airlineCode || combo.airlineCode || null,
    originalPrice,
    price,
    discountPercent,
    comboDiscountPercent: discountPercent,
    savings,
    availableSeats,
    departDate: effectiveDepartDate,
    returnDate: effectiveReturnDate,
    estimatedGroupTotal: price * requestedGuests,
    hotelDetails: matchedHotel
      ? {
          id: matchedHotel.id,
          name: matchedHotel.name,
          city: matchedHotel.city,
          address: matchedHotel.address,
          stars: matchedHotel.stars,
          rating: matchedHotel.rating,
          availableRooms: matchedHotel.availableRooms,
          roomId: matchedRoom?.id || null,
          roomName: matchedRoom?.name || combo.roomType,
          pricePerNight: roomPricePerNight,
          nights,
          hotelTotalRoomCost,
          hotelPricePerGuest,
          image: matchedHotel.image,
        }
      : null,
    flightDetails: {
      originAirport: originCode || null,
      originMeta: originCode ? getAirportMeta(originCode) : null,
      destinationAirport: destinationCode || null,
      destinationMeta: destinationCode ? getAirportMeta(destinationCode) : null,
      departDate: effectiveDepartDate,
      returnDate: effectiveReturnDate,
      outboundFlight: summarizeFlight(
        outboundFlight,
        outboundPricing,
        effectiveDepartDate,
      ),
      returnFlight: summarizeFlight(
        returnFlight,
        returnPricing,
        effectiveReturnDate,
      ),
      roundTripPricePerGuest: transportPricePerGuest,
    },
    pricingBreakdown: {
      pricingMode: useDynamicPricing ? 'DYNAMIC_DB' : 'MANUAL',
      departDate: effectiveDepartDate,
      returnDate: effectiveReturnDate,
      nights,
      guestsPerRoom,
      requestedGuests,
      hotelId: matchedHotel?.id || combo.hotelId || null,
      hotelName: matchedHotel?.name || combo.hotel || null,
      roomPricePerNight,
      hotelTotalRoomCost,
      hotelPricePerGuest,
      transportType: 'FLIGHT',
      outboundFlightId: outboundFlight?.id || null,
      outboundFlightNumber: outboundFlight?.flightNumber || null,
      outboundFlightPrice,
      returnFlightId: returnFlight?.id || null,
      returnFlightNumber: returnFlight?.flightNumber || null,
      returnFlightPrice,
      transportPricePerGuest,
      extraAddonPerGuest,
      originalPrice,
      discountPercent,
      savings,
      finalPricePerGuest: price,
      estimatedGroupTotal: price * requestedGuests,
    },
  };
}
