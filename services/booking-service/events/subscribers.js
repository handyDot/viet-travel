import { eventBus, EVENT_TYPES } from '../../shared/index.js';
import {
  orders,
  findOrderById,
  updateOrderStatusInDb,
  releaseOrderLocks,
  cancelOrderAndRelease,
} from '../db.js';

/** Đăng ký lắng nghe sự kiện bất đồng bộ từ Payment Service qua Redis Pub/Sub. */
export function registerBookingSubscribers() {
  // 1. PAYMENT_SUCCESS -> Chuyển đơn sang CONFIRMED & phát tán ORDER_CONFIRMED
  eventBus.subscribe(
    EVENT_TYPES.PAYMENT_SUCCESS,
    async (data) => {
      const orderId = data?.orderId;
      if (!orderId) return;

      console.log(
        `\n[Booking Service] Xử lý sự kiện PAYMENT_SUCCESS cho Order: ${orderId}`,
      );
      let order = orders.find((o) => o.id === orderId);
      if (order) {
        order.status = 'CONFIRMED';
        order.updatedAt = new Date().toISOString();
      }

      await updateOrderStatusInDb(orderId, 'CONFIRMED');
      if (!order) {
        const found = await findOrderById(orderId);
        order = found?.order || null;
        if (order) order.status = 'CONFIRMED';
      }
      if (order) {
        await releaseOrderLocks(order, 'Thanh toán thành công (PAYMENT_SUCCESS)');
      }
      console.log(
        `[Booking Service] Đơn hàng ${orderId} đã chuyển trạng thái -> CONFIRMED`,
      );

      eventBus.publish(
        EVENT_TYPES.ORDER_CONFIRMED,
        {
          orderId,
          customerEmail: order?.customerEmail || null,
          totalAmount: data?.amount ?? order?.totalAmount ?? 0,
        },
        'BookingService',
      );
    },
    'BookingService',
  );

  // 2. PAYMENT_FAILED -> Chuyển đơn sang CANCELLED, giải phóng Redis Lock & phát ORDER_CANCELLED hoàn chỗ
  eventBus.subscribe(
    EVENT_TYPES.PAYMENT_FAILED,
    async (data) => {
      const orderId = data?.orderId;
      if (!orderId) return;

      console.log(
        `\n[Booking Service] Xử lý sự kiện PAYMENT_FAILED cho Order: ${orderId}`,
      );
      await cancelOrderAndRelease({
        orderId,
        reason: data?.reason || `đơn ${orderId} thanh toán thất bại`,
        emitEvent: true,
      });
      console.log(
        `[Booking Service] Đơn hàng ${orderId} đã chuyển trạng thái -> CANCELLED`,
      );
    },
    'BookingService',
  );
}
