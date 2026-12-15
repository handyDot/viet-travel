import crypto from 'crypto';
import express from 'express';
import { sharedRedis } from '../../shared/index.js';
import {
  listItineraries,
  findItineraryById,
  saveItineraryRecord,
  confirmItineraryRecord,
} from '../db.js';
import {
  catalogBreaker,
  resolveBudgetCategory,
  resolveDaysCount,
  buildCacheKey,
  fetchCatalogWithBreaker,
  buildItineraryPlan,
} from '../utils/planner.js';
import {
  generateAiItineraryPlan,
  chatWithTravelAssistant,
  isGeminiConfigured,
} from '../utils/geminiPlanner.js';

const router = express.Router();

// POST /itineraries/chat (Tư vấn hội thoại trực tiếp bằng Google Gemini AI + Catalog thật)
router.post('/chat', async (req, res) => {
  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung câu hỏi du lịch.',
      });
    }

    const trimmedMsg = message.trim();
    const useCache = !Array.isArray(history) || history.length === 0;
    const catalogVersion = (await sharedRedis.getCache('catalog:version')) || 'v0';
    const chatCacheKey = `itinerary:chat:${catalogVersion}:${encodeURIComponent(trimmedMsg.toLowerCase())}`;

    if (useCache) {
      const cachedChat = await sharedRedis.getCache(chatCacheKey);
      if (cachedChat) {
        res.setHeader('X-Cache', 'HIT');
        return res.json({
          success: true,
          cached: true,
          ...cachedChat,
        });
      }
    }

    const assistantResult = await chatWithTravelAssistant({
      message: trimmedMsg,
      history,
    });

    const payload = {
      aiPowered: assistantResult.aiPowered,
      model: assistantResult.modelUsed,
      data: {
        reply: assistantResult.reply,
        detectedDestination: assistantResult.detectedDestination,
        detectedDays: assistantResult.detectedDays,
        suggestedItems: assistantResult.suggestedItems,
        ctaLabel: assistantResult.ctaLabel,
        ctaPath: assistantResult.ctaPath,
      },
    };

    if (useCache && assistantResult.aiPowered) {
      await sharedRedis.setCache(chatCacheKey, payload, 300);
    }

    res.setHeader('X-Cache', 'MISS');
    return res.json({
      success: true,
      cached: false,
      ...payload,
    });
  } catch (error) {
    console.error('[Itinerary Service Chat] Lỗi tư vấn AI:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

// POST /itineraries/generate
router.post('/generate', async (req, res) => {
  try {
    const {
      destinationCity = 'Đà Nẵng',
      startDate,
      endDate,
      durationDays,
      budget,
      budgetCategory: rawCategory,
      preferences = [],
      userId = 'usr_consumer_001',
    } = req.body;

    const daysCount = resolveDaysCount({ durationDays, startDate, endDate });
    const budgetCategory =
      rawCategory || resolveBudgetCategory(budget, daysCount);

    // Bước 1: Kiểm tra Redis Cache (gắn kèm catalogVersion để tự làm mới khi Admin sửa catalog)
    const catalogVersion = (await sharedRedis.getCache('catalog:version')) || 'v0';
    const cacheKey = `${buildCacheKey(destinationCity, daysCount, budgetCategory)}:${catalogVersion}`;
    const cachedItinerary = await sharedRedis.getCache(cacheKey);

    if (cachedItinerary) {
      console.log(
        `[Redis Caching] Cache HIT: Tìm thấy lịch trình ${destinationCity} trong Redis Cache! (${cacheKey})`,
      );
      const userDraftItinerary = {
        ...cachedItinerary,
        id: `itin_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
        userId,
        startDate: startDate || new Date().toISOString().split('T')[0],
        endDate:
          endDate ||
          new Date(Date.now() + daysCount * 86400000).toISOString().split('T')[0],
        status: 'DRAFT',
        fromCache: true,
        createdAt: new Date().toISOString(),
      };

      const savedDraft = await saveItineraryRecord(userDraftItinerary);
      res.setHeader('X-Cache', 'HIT');

      return res.status(201).json({
        success: true,
        message: 'Gợi ý lịch trình thành công.',
        cached: true,
        data: savedDraft,
      });
    }

    console.log(
      `[Redis Caching] Cache MISS: Chưa có cache cho ${cacheKey}. Đang gọi Catalog Service...`,
    );
    console.log(
      `[Synchronous REST Call] Itinerary Service -> Catalog Service: GET /catalog/hotels?city=${destinationCity}`,
    );

    // Bước 2: Gọi đồng bộ Catalog Service (Circuit Breaker)
    const catalogData = await fetchCatalogWithBreaker(
      destinationCity,
      budgetCategory,
    );
    const selectedHotel = catalogData.hotel;

    // Bước 3: Ưu tiên dùng Google Gemini AI xây dựng lịch trình, fallback về rule-based nếu offline/lỗi
    const aiPlan = await generateAiItineraryPlan({
      destinationCity,
      daysCount,
      budget,
      budgetCategory,
      preferences,
      catalogData,
    });

    const fallbackPlan = aiPlan
      ? null
      : buildItineraryPlan({
          destinationCity,
          daysCount,
          budgetCategory,
          selectedHotel,
          attractions: catalogData.attractions,
        });

    const plan = aiPlan || fallbackPlan;

    // Bước 4: Tạo bản nháp lịch trình và lưu xuống MongoDB + In-Memory Fallback
    const newItinerary = {
      id: `itin_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
      userId,
      title:
        aiPlan?.title ||
        `Lịch Trình Khám Phá ${destinationCity} ${daysCount}N${daysCount > 1 ? daysCount - 1 : 1}Đ`,
      summary: aiPlan?.summary || '',
      aiPowered: Boolean(aiPlan),
      modelUsed: aiPlan?.modelUsed || (isGeminiConfigured() ? 'fallback-rule' : 'rule-based'),
      destinationCity,
      durationDays: daysCount,
      startDate: startDate || new Date().toISOString().split('T')[0],
      endDate:
        endDate ||
        new Date(Date.now() + daysCount * 86400000).toISOString().split('T')[0],
      userBudget: budget ? Number(budget) : plan.estimatedCost,
      budgetCategory,
      estimatedCost: plan.estimatedCost,
      currency: 'VND',
      hotelRecommendation: selectedHotel,
      preferences,
      status: 'DRAFT',
      days: plan.days,
      createdAt: new Date().toISOString(),
    };

    const savedItinerary = await saveItineraryRecord(newItinerary);

    // Bước 5: Lưu vào Redis Cache (AI thật lưu 600s; fallback chỉ lưu ngắn 60s)
    const cacheTtl = aiPlan ? 600 : 60;
    await sharedRedis.setCache(cacheKey, savedItinerary, cacheTtl);
    console.log(
      `[Redis Caching] Đã lưu bản nháp lịch trình vào Redis Cache! Key: ${cacheKey} (TTL: ${cacheTtl}s)`,
    );

    res.setHeader('X-Cache', 'MISS');
    res.status(201).json({
      success: true,
      message: 'Gợi ý lịch trình thành công.',
      cached: false,
      data: newItinerary,
    });
  } catch (error) {
    console.error('[Itinerary Service] Lỗi sinh lịch trình:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /itineraries
router.get('/', async (req, res) => {
  try {
    const { userId, status, city } = req.query;
    const results = await listItineraries({ userId, status, city });
    res.json({ success: true, count: results.length, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /itineraries/circuit-breaker/status (Đặt trước /:id)
router.get('/circuit-breaker/status', (req, res) => {
  res.json({ success: true, data: catalogBreaker.getStatus() });
});

// GET /itineraries/:id
router.get('/:id', async (req, res) => {
  try {
    const item = await findItineraryById(req.params.id);
    if (!item) {
      return res
        .status(404)
        .json({ success: false, message: 'Không tìm thấy lịch trình' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /itineraries/:id/confirm
router.post('/:id/confirm', async (req, res) => {
  try {
    const item = await confirmItineraryRecord(req.params.id);
    if (!item) {
      return res
        .status(404)
        .json({ success: false, message: 'Không tìm thấy lịch trình' });
    }
    res.json({
      success: true,
      message:
        'Đã xác nhận lịch trình thành công. Bạn có thể tiếp tục đặt chỗ ngay.',
      data: item,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /itineraries/cache
router.delete('/cache', async (req, res) => {
  const { city, days, category } = req.query;
  if (city && days && category) {
    const key = buildCacheKey(city, days, category);
    await sharedRedis.deleteCache(key);
    return res.json({
      success: true,
      message: 'Đã làm mới dữ liệu gợi ý lịch trình.',
    });
  }
  res.json({
    success: true,
    message: 'Vui lòng cung cấp đầy đủ thông tin hành trình cần làm mới.',
  });
});

export default router;
