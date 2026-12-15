import { EventEmitter } from 'events';
import crypto from 'crypto';
import { createEventPayload } from './events.js';
import { getOptionalEnv, requireEnv } from './env.js';

class MicroserviceEventBus extends EventEmitter {
  constructor() {
    super();
    this.instanceId = `${process.pid}-${crypto.randomUUID()}`;
    this.eventHistory = [];
    this.maxHistory = 100;
    this.redisPublisher = null;
    this.redisSubscriber = null;
    this.isRedisConnected = false;
    this.channelName = 'dulich_microservices_bus';

    this.initRedis();
  }

  /**
   * Khởi tạo kết nối Redis Pub/Sub nếu môi trường cung cấp REDIS_HOST
   */
  async initRedis() {
    const redisHost = getOptionalEnv('REDIS_HOST');
    if (!redisHost) {
      console.log('[Event Bus] Chế độ In-Memory (chưa cấu hình REDIS_HOST)');
      return;
    }

    try {
      const { default: Redis } = await import('ioredis');
      const redisPort = Number(requireEnv('REDIS_PORT'));

      this.redisPublisher = new Redis({
        host: redisHost,
        port: redisPort,
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: (times) => (times > 3 ? null : 2000)
      });

      this.redisSubscriber = new Redis({
        host: redisHost,
        port: redisPort,
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: (times) => (times > 3 ? null : 2000)
      });

      await this.redisPublisher.connect();
      await this.redisSubscriber.connect();
      this.isRedisConnected = true;
      console.log(`[Event Bus] Đã kết nối Redis Pub/Sub thành công tại: ${redisHost}:${redisPort}`);

      // Lắng nghe các sự kiện từ các microservices khác trong cụm
      await this.redisSubscriber.subscribe(this.channelName);
      this.redisSubscriber.on('message', (ch, msg) => {
        try {
          const { eventType, payload, source } = JSON.parse(msg);
          // Tránh duplicate nếu event do chính process này vừa phát tán
          if (payload && payload.instanceId !== this.instanceId) {
            this.emit(eventType, payload);
            this.emit('*', payload);
          }
        } catch (e) {
          console.warn('[Event Bus] Lỗi giải mã message Redis:', e.message);
        }
      });
    } catch (err) {
      console.warn(`[Event Bus] Không thể kết nối Redis Pub/Sub (${redisHost}): ${err.message}. Sử dụng in-memory fallback.`);
      this.isRedisConnected = false;
    }
  }

  /**
   * Phát tán sự kiện (Publish)
   * Tương thích với cơ chế Redis PUBLISH channel message
   */
  publish(eventType, data, sourceService = 'UnknownService') {
    const payload = createEventPayload(eventType, data, sourceService);
    payload.processId = process.pid;
    payload.instanceId = this.instanceId;
    
    // Lưu lịch sử phục vụ Admin giám sát luồng bất đồng bộ
    this.eventHistory.unshift(payload);
    if (this.eventHistory.length > this.maxHistory) {
      this.eventHistory.pop();
    }

    console.log(`\n[Redis Pub/Sub Bus] EVENT EMITTED: ${eventType}`);
    console.log(`   Source: ${sourceService} | EventID: ${payload.eventId}`);
    console.log(`   Payload:`, JSON.stringify(data));

    // Kích hoạt local listeners
    this.emit(eventType, payload);
    this.emit('*', payload);

    // Phát tán qua mạng Redis Pub/Sub nếu kết nối
    if (this.isRedisConnected && this.redisPublisher) {
      this.redisPublisher.publish(this.channelName, JSON.stringify({ eventType, payload, source: sourceService }))
        .catch(err => console.warn('[Event Bus] Lỗi publish qua Redis:', err.message));
    }

    return payload;
  }

  /**
   * Đăng ký lắng nghe sự kiện (Subscribe)
   * Tương thích với cơ chế Redis SUBSCRIBE channel
   */
  subscribe(eventType, handler, consumerName = 'AnonymousConsumer') {
    console.log(`[Redis Pub/Sub Bus] ${consumerName} SUBSCRIBED to topic: ${eventType}`);
    this.on(eventType, (payload) => {
      try {
        console.log(`[Redis Pub/Sub Bus] ${consumerName} RECEIVED event: ${eventType} (${payload.eventId})`);
        handler(payload.data, payload);
      } catch (err) {
        console.error(`[Redis Pub/Sub Bus] Error in consumer ${consumerName}:`, err.message);
      }
    });
  }

  /**
   * Lấy lịch sử sự kiện đã phát tán
   */
  getHistory() {
    return this.eventHistory;
  }
}

// Singleton Event Bus instance chia sẻ giữa các service
export const eventBus = new MicroserviceEventBus();
