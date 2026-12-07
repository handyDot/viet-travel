/**
 * =========================================================================
 * CIRCUIT BREAKER PATTERN CHO KIẾN TRÚC SOA / MICROSERVICES
 * Ngăn chặn lỗi dây chuyền (Cascading Failure) khi gọi liên dịch vụ (Inter-service call)
 * 3 Trạng thái chuẩn:
 *   - CLOSED: Bình thường, mọi request đều đi qua
 *   - OPEN: Ngắt mạch khi tỷ lệ lỗi vượt ngưỡng, lập tức trả về Fallback
 *   - HALF-OPEN: Thử nghiệm gửi request thăm dò xem service đích đã phục hồi chưa
 * =========================================================================
 */

export class CircuitBreaker {
  constructor(serviceName, options = {}) {
    this.serviceName = serviceName;
    this.failureThreshold = options.failureThreshold || 3;    // Số lần lỗi liên tiếp để ngắt mạch
    this.cooldownPeriod = options.cooldownPeriod || 5000;      // Thời gian chờ phục hồi (ms)
    
    this.state = 'CLOSED'; // 'CLOSED', 'OPEN', 'HALF-OPEN'
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.successCount = 0;
  }

  async execute(action, fallback) {
    const now = Date.now();

    // Kiểm tra xem mạch đang OPEN đã hết thời gian chờ (Cooldown) chưa
    if (this.state === 'OPEN') {
      if (now - this.lastFailureTime >= this.cooldownPeriod) {
        this.state = 'HALF-OPEN';
        console.log(`\n🔄 [Circuit Breaker] ${this.serviceName} chuyển sang trạng thái HALF-OPEN (Đang thăm dò phục hồi...)`);
      } else {
        console.warn(`\n⚡ [Circuit Breaker] ${this.serviceName} đang OPEN (Ngắt mạch). Kích hoạt Fallback ngay lập tức!`);
        return typeof fallback === 'function' ? fallback() : fallback;
      }
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure(err);
      if (fallback) {
        console.log(`🛡️ [Circuit Breaker] Áp dụng Fallback cho ${this.serviceName}:`, err.message);
        return typeof fallback === 'function' ? fallback(err) : fallback;
      }
      throw err;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    if (this.state === 'HALF-OPEN') {
      this.state = 'CLOSED';
      console.log(`\n✅ [Circuit Breaker] ${this.serviceName} đã phục hồi thành công. Mạch đóng lại (CLOSED).`);
    }
  }

  onFailure(err) {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    console.error(`❌ [Circuit Breaker] Lỗi khi gọi ${this.serviceName} (Lần ${this.failureCount}/${this.failureThreshold}):`, err.message);

    if (this.failureCount >= this.failureThreshold || this.state === 'HALF-OPEN') {
      this.state = 'OPEN';
      console.error(`\n🚨 [Circuit Breaker] CẢNH BÁO: ${this.serviceName} đã NGẮT MẠCH (OPEN)! Tạm dừng chuyển tiếp request.`);
    }
  }

  getStatus() {
    return {
      serviceName: this.serviceName,
      state: this.state,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime
    };
  }
}

