/**
 * Middleware Distributed Tracing: Tự động gán và truyền X-Correlation-ID
 * Giúp truy vết luồng thực thi xuyên suốt các Microservices
 */
export const correlationIdMiddleware = (req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || `trace_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`;
  
  // Gắn vào request object để các controller/service sử dụng
  req.correlationId = correlationId;
  
  // Trả về trong response headers để Client theo dõi
  res.setHeader('X-Correlation-ID', correlationId);

  next();
};

