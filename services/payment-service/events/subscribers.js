import { eventBus, EVENT_TYPES } from '../../shared/index.js';
import {
  transactions,
  createTransactionRecord,
  findOrLoadTransaction,
  findTransactionInDb,
  persistTransactionToDb,
} from '../db.js';

/** Đăng ký lắng nghe sự kiện ORDER_CREATED & ORDER_CANCELLED từ Booking Service qua Redis Pub/Sub. */
export function registerPaymentSubscribers() {
  eventBus.subscribe(
    EVENT_TYPES.ORDER_CREATED,
    async (data) => {
      console.log(
        `\n[Payment Service] Nhận sự kiện ORDER_CREATED cho Order: ${data.orderId}`,
      );
      if (transactions.some((t) => t.orderId === data.orderId)) return;

      const newTx = createTransactionRecord({
        orderId: data.orderId,
        userId: data.userId || 'usr_consumer_001',
        amount: data.totalAmount || 2850000,
      });

      // Đưa ngay vào RAM trước khi await DB để tránh race condition ngay sau checkout
      transactions.unshift(newTx);
      console.log(
        `[Payment Service] Đã tạo bản ghi Transaction ${newTx.id} (Trạng thái: INITIATED)`,
      );

      const dbExisting = await findTransactionInDb({ orderId: data.orderId });
      if (dbExisting && dbExisting.id !== newTx.id) {
        const idx = transactions.findIndex((t) => t.id === newTx.id);
        if (idx >= 0) transactions.splice(idx, 1, dbExisting);
        return;
      }

      await persistTransactionToDb(newTx);
    },
    'PaymentService',
  );

  // Đồng bộ hủy giao dịch INITIATED khi đơn bị hủy hoặc hết hạn thanh toán ở Booking Service
  eventBus.subscribe(
    EVENT_TYPES.ORDER_CANCELLED,
    async (data) => {
      const orderId = data?.orderId;
      if (!orderId) return;

      const tx = await findOrLoadTransaction({ orderId });
      if (!tx || tx.status !== 'INITIATED') return;

      tx.status = 'FAILED';
      tx.completedAt = new Date().toISOString();
      tx.gatewayResponse = {
        ...(tx.gatewayResponse || {}),
        orderCode: orderId,
        cancelReason: data?.reason || 'Đơn hàng đã bị hủy hoặc quá hạn thanh toán',
      };
      await persistTransactionToDb(tx);
      console.log(
        `❌ [Payment Service] Đã đồng bộ Transaction ${tx.id} (Order ${orderId}) -> FAILED (${tx.gatewayResponse.cancelReason})`,
      );
    },
    'PaymentService',
  );
}
