/**
 * Quy ước danh mục Event Names & Event Types trong hệ thống Microservices
 * Sử dụng cho Redis Pub/Sub Broker
 */
export const EVENT_TYPES = {
  // Booking Service Events
  ORDER_CREATED: 'ORDER_CREATED',
  ORDER_CANCELLED: 'ORDER_CANCELLED',
  ORDER_CONFIRMED: 'ORDER_CONFIRMED',

  // Payment Service Events
  PAYMENT_SUCCESS: 'PAYMENT_SUCCESS',
  PAYMENT_FAILED: 'PAYMENT_FAILED',

  // Catalog Service Events
  HOTEL_UPDATED: 'HOTEL_UPDATED',
  ROOM_RESERVED: 'ROOM_RESERVED'
};

/**
 * Tạo chuẩn hoá payload của một Event
 */
export const createEventPayload = (eventType, data, sourceService) => {
  return {
    eventId: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    eventType,
    sourceService,
    timestamp: new Date().toISOString(),
    data
  };
};

