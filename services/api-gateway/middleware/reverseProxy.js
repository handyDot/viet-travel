/**
 * =========================================================================
 * API GATEWAY REVERSE PROXY MODULE (SOA ARCHITECTURE)
 * =========================================================================
 * Chức năng:
 *   1. Chuyển tiếp request (Reverse Proxy) từ Gateway tới các Microservices.
 *   2. Hỗ trợ 2 chế độ thông minh:
 *      - NETWORK_PROXY: Forward qua giao thức HTTP khi chạy Docker / Kubernetes / Cloud.
 *      - IN_PROCESS_FALLBACK: Chạy trực tiếp sub-app Express khi chạy Local Monolithic / Tests.
 *   3. Context Injection (SOA Gateway Pattern):
 *      - Inject JWT Identity Context (X-User-Id, X-User-Role, X-User-Email, X-User-Name)
 *      - Inject Distributed Tracing (X-Correlation-ID)
 *      - Inject Gateway Metadata (X-Forwarded-For, X-Forwarded-Host, X-Forwarded-Proto, X-Gateway-Time)
 *   4. Xử lý Timeout an toàn (504 Gateway Timeout) & lỗi mạng (502 Bad Gateway).
 *   5. Route Registry: Bảng quản lý và giám sát các tuyến đường Reverse Proxy.
 * =========================================================================
 */

import crypto from 'crypto';

// Bảng lưu trữ cấu hình các route Reverse Proxy đã đăng ký trong Gateway
const proxyRoutesRegistry = [];

/**
 * Đăng ký thông tin tuyến đường Reverse Proxy
 */
export function registerProxyRoute(info) {
  proxyRoutesRegistry.push({
    serviceId: info.serviceId,
    serviceName: info.serviceName,
    gatewayPrefix: info.gatewayPrefix,
    downstreamPrefix: info.downstreamPrefix,
    targetUrl: info.targetUrl || 'IN_PROCESS_SUB_APP',
    mode: info.targetUrl ? 'NETWORK_PROXY' : 'IN_PROCESS_FALLBACK',
    registeredAt: new Date().toISOString()
  });
}

/**
 * Lấy toàn bộ danh sách tuyến đường Reverse Proxy để theo dõi qua API System
 */
export function getProxyRoutesRegistry() {
  return proxyRoutesRegistry;
}

/**
 * Tạo Middleware Reverse Proxy chuyên dụng cho từng Microservice
 * 
 * @param {Object} options
 * @param {string} options.serviceId - Mã dịch vụ (vd: 'identity-service')
 * @param {string} options.serviceName - Tên dịch vụ (vd: 'Identity Service')
 * @param {string} [options.targetUrl] - URL đích của Microservice (vd: 'http://identity-service:5001')
 * @param {string} options.gatewayPrefix - Tiền tố route tại Gateway (vd: '/api/v1/catalog')
 * @param {string} [options.downstreamPrefix=''] - Tiền tố route tại Microservice (vd: '/catalog')
 * @param {Function} [options.fallbackApp] - Express sub-app dùng khi không có targetUrl
 * @param {number} [options.timeoutMs=15000] - Thời gian chờ tối đa (ms)
 */
export function createReverseProxy(options) {
  const {
    serviceId = 'unknown-service',
    serviceName = 'Unnamed Service',
    targetUrl,
    gatewayPrefix = '',
    downstreamPrefix = '',
    fallbackApp,
    timeoutMs = 15000
  } = options;

  // Đăng ký vào Registry giám sát
  registerProxyRoute({
    serviceId,
    serviceName,
    gatewayPrefix,
    downstreamPrefix,
    targetUrl: targetUrl || null
  });

  // =========================================================================
  // CHẾ ĐỘ 1: NETWORK REVERSE PROXY (KHI CÓ BIẾN MÔI TRƯỜNG TARGET_URL)
  // =========================================================================
  if (targetUrl) {
    const cleanTargetUrl = targetUrl.replace(/\/+$/, '');

    return async (req, res) => {
      const startTime = Date.now();
      const correlationId = req.correlationId || req.headers['x-correlation-id'] || `corr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

      // 1. Tính toán đường dẫn đích (Target Downstream Path)
      // Loại bỏ tiền tố gatewayPrefix từ originalUrl, bảo toàn query string (?customerEmail=...)
      let subPath = req.originalUrl;
      if (gatewayPrefix && subPath.startsWith(gatewayPrefix)) {
        subPath = subPath.slice(gatewayPrefix.length);
      }

      // Đảm bảo subPath bắt đầu bằng '/' hoặc '?' (nếu ngay sau prefix là query string)
      if (!subPath.startsWith('/') && !subPath.startsWith('?')) {
        subPath = '/' + subPath;
      }

      // Ghép với downstreamPrefix nếu có
      let finalPath = downstreamPrefix
        ? `${downstreamPrefix.replace(/\/+$/, '')}${subPath.startsWith('?') ? subPath : subPath}`
        : (subPath.startsWith('?') ? `/${subPath}` : subPath);
      if (!finalPath.startsWith('/')) {
        finalPath = '/' + finalPath;
      }

      const fullDestinationUrl = `${cleanTargetUrl}${finalPath}`;

      // 2. Chuẩn bị Forward Headers & Inject SOA Gateway Context
      const forwardHeaders = { ...req.headers };
      delete forwardHeaders.host;
      delete forwardHeaders.connection;
      delete forwardHeaders['keep-alive'];
      delete forwardHeaders['transfer-encoding'];
      delete forwardHeaders.upgrade;
      delete forwardHeaders['content-length'];
      delete forwardHeaders.expect;
      delete forwardHeaders.te;
      delete forwardHeaders.trailer;
      delete forwardHeaders['proxy-connection'];
      // Luôn xóa các header định danh do client gửi lên để chống giả mạo (header spoofing)
      delete forwardHeaders['x-user-id'];
      delete forwardHeaders['x-user-email'];
      delete forwardHeaders['x-user-role'];
      delete forwardHeaders['x-user-name'];

      // Inject Distributed Tracing & Metadata
      forwardHeaders['x-correlation-id'] = correlationId;
      forwardHeaders['x-gateway-source'] = 'api-gateway';
      forwardHeaders['x-gateway-time'] = new Date().toISOString();
      forwardHeaders['x-forwarded-for'] = req.ip || req.socket.remoteAddress || '';
      forwardHeaders['x-forwarded-host'] = req.get('host') || '';
      forwardHeaders['x-forwarded-proto'] = req.protocol;

      // Inject Identity Context từ JWT đã được Gateway xác thực
      if (req.user) {
        forwardHeaders['x-user-id'] = String(req.user.id || '');
        forwardHeaders['x-user-email'] = String(req.user.email || '');
        forwardHeaders['x-user-role'] = String(req.user.role || '');
        if (req.user.fullName) {
          forwardHeaders['x-user-name'] = encodeURIComponent(req.user.fullName);
        }
      }

      // 3. Chuẩn bị Fetch Request
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const fetchOptions = {
        method: req.method,
        headers: forwardHeaders,
        signal: controller.signal
      };

      // Chuyển tiếp Body cho các phương thức có body (POST, PUT, PATCH, DELETE)
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
        if (req.body && Object.keys(req.body).length > 0) {
          fetchOptions.headers['content-type'] = 'application/json';
          fetchOptions.body = JSON.stringify(req.body);
        }
      }

      // 4. Gửi request sang Microservice
      try {
        const upstreamResponse = await fetch(fullDestinationUrl, fetchOptions);
        clearTimeout(timeoutId);

        const latency = Date.now() - startTime;

        // Chuyển tiếp HTTP Status
        res.status(upstreamResponse.status);

        // Chuyển tiếp Response Headers (bỏ các headers do HTTP stack quản lý)
        upstreamResponse.headers.forEach((val, key) => {
          const lower = key.toLowerCase();
          if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(lower)) {
            res.setHeader(key, val);
          }
        });

        res.setHeader('x-gateway-latency-ms', `${latency}`);

        // Trả kết quả SSE Stream, JSON hoặc Text
        const contentType = upstreamResponse.headers.get('content-type') || '';
        if (contentType.includes('text/event-stream') && upstreamResponse.body) {
          res.flushHeaders?.();
          const reader = upstreamResponse.body.getReader();
          res.on('close', () => {
            if (!res.writableFinished) {
              reader.cancel().catch(() => {});
            }
          });
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) res.write(Buffer.from(value));
          }
          return res.end();
        }
        if (contentType.includes('application/json')) {
          const jsonBody = await upstreamResponse.json();
          return res.json(jsonBody);
        }
        const textBody = await upstreamResponse.text();
        return res.send(textBody);

      } catch (err) {
        clearTimeout(timeoutId);
        const latency = Date.now() - startTime;

        if (err.name === 'AbortError') {
          console.error(`[Gateway Timeout] ${req.method} ${req.originalUrl} -> ${fullDestinationUrl} (${latency}ms)`);
          return res.status(504).json({
            success: false,
            statusCode: 504,
            error: 'Gateway Timeout',
            service: serviceName,
            message: `Dịch vụ "${serviceName}" không phản hồi trong ${timeoutMs}ms.`,
            correlationId,
            timestamp: new Date().toISOString()
          });
        }

        const errorDetail = err.cause?.message
          ? `${err.message}: ${err.cause.message}`
          : err.message;
        console.error(`[Gateway Proxy Error] ${req.method} ${req.originalUrl} -> ${fullDestinationUrl}: ${errorDetail}`);
        return res.status(502).json({
          success: false,
          statusCode: 502,
          error: 'Bad Gateway',
          service: serviceName,
          targetUrl: cleanTargetUrl,
          message: 'Hệ thống đang bận hoặc tạm gián đoạn kết nối. Vui lòng thử lại sau.',
          detail: errorDetail,
          correlationId,
          timestamp: new Date().toISOString()
        });
      }
    };
  }

  // =========================================================================
  // CHẾ ĐỘ 2: IN-PROCESS SUB-APP FALLBACK (KHI KHÔNG CÓ TARGET_URL)
  // =========================================================================
  if (fallbackApp) {
    return (req, res, next) => {
      // Luôn xóa header định danh từ client trước khi inject từ JWT hợp lệ
      delete req.headers['x-user-id'];
      delete req.headers['x-user-email'];
      delete req.headers['x-user-role'];
      delete req.headers['x-user-name'];

      // Inject context headers cho in-process request
      if (req.user) {
        req.headers['x-user-id'] = String(req.user.id || '');
        req.headers['x-user-email'] = String(req.user.email || '');
        req.headers['x-user-role'] = String(req.user.role || '');
      }

      // Chuẩn hóa req.url để sub-app hiểu đúng route
      if (downstreamPrefix) {
        // Nếu sub-app yêu cầu prefix (ví dụ /catalog/hotels)
        const subPath = req.url.startsWith('/') ? req.url : '/' + req.url;
        req.url = `${downstreamPrefix.replace(/\/+$/, '')}${subPath}`;
      }

      fallbackApp(req, res, next);
    };
  }

  // Fallback khi không có cấu hình
  return (req, res) => {
    res.status(503).json({
      success: false,
      statusCode: 503,
      error: 'Service Unavailable',
      service: serviceName,
      message: `Dịch vụ "${serviceName}" chưa được cấu hình địa chỉ URL hoặc sub-app.`,
      timestamp: new Date().toISOString()
    });
  };
}

export default createReverseProxy;
