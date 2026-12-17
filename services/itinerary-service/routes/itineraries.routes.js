import crypto from 'crypto';
import express from 'express';
import { sharedRedis } from '../../shared/index.js';
import {
  listItineraries,
  findItineraryById,
  saveItineraryRecord,
  confirmItineraryRecord,
  deleteItineraryRecord,
} from '../db.js';
import {
  catalogBreaker,
  normalizeViText,
  resolveBudgetCategory,
  resolveDaysCount,
  buildCacheKey,
  fetchCatalogWithBreaker,
  buildItineraryPlan,
} from '../utils/planner.js';
import {
  generateAiItineraryPlan,
  chatWithTravelAssistant,
  streamTravelAssistantChat,
  isGeminiConfigured,
} from '../utils/geminiPlanner.js';

const router = express.Router();

function buildNormalizedChatCacheKey({ catalogVersion, message, context = {} }) {
  const normMsg = normalizeViText(message);
  const normCity = normalizeViText(context?.selectedCity || '');
  const tierScope = String(context?.budgetTier || 'auto').toLowerCase();
  const cleanPath = String(context?.currentPath || '').split('?')[0];
  const entityScope = /^\/(tours|hotels|combos|destinations)\/[^/]+$/i.test(cleanPath)
    ? cleanPath.toLowerCase()
    : 'global';
  return `itinerary:chat:${catalogVersion}:${encodeURIComponent(normCity)}:${encodeURIComponent(tierScope)}:${encodeURIComponent(entityScope)}:${encodeURIComponent(normMsg)}`;
}

function buildChatResponsePayload(assistantResult) {
  return {
    aiPowered: assistantResult.aiPowered,
    model: assistantResult.modelUsed,
    data: {
      reply: assistantResult.reply,
      detectedDestination: assistantResult.detectedDestination,
      detectedDays: assistantResult.detectedDays,
      budgetTier: assistantResult.budgetTier || '',
      budgetTierLabel: assistantResult.budgetTierLabel || '',
      budgetBreakdown: assistantResult.budgetBreakdown || null,
      estimatedBudgetVnd: assistantResult.estimatedBudgetVnd || 0,
      budgetNote: assistantResult.budgetNote || '',
      days: Array.isArray(assistantResult.days) ? assistantResult.days : [],
      followUps: Array.isArray(assistantResult.followUps)
        ? assistantResult.followUps
        : [],
      suggestedItems: assistantResult.suggestedItems || [],
      ctaLabel: assistantResult.ctaLabel,
      ctaPath: assistantResult.ctaPath,
    },
  };
}

function writeSseEvent(res, eventName, data) {
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

// POST /itineraries/chat (Tư vấn hội thoại JSON chuẩn + Catalog thật)
router.post('/chat', async (req, res) => {
  try {
    const { message, history = [], context = {} } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung câu hỏi du lịch.',
      });
    }

    const trimmedMsg = message.trim();
    const useCache = !Array.isArray(history) || history.length === 0;
    const catalogVersion = (await sharedRedis.getCache('catalog:version')) || 'v0';
    const chatCacheKey = buildNormalizedChatCacheKey({
      catalogVersion,
      message: trimmedMsg,
      context,
    });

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
      context,
    });

    const payload = buildChatResponsePayload(assistantResult);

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

// POST /itineraries/chat/stream (SSE Streaming từng chữ trực tiếp về giao diện Web)
router.post('/chat/stream', async (req, res) => {
  const { message, history = [], context = {} } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập nội dung câu hỏi du lịch.',
    });
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableFinished) {
      clientClosed = true;
    }
  });

  try {
    const trimmedMsg = message.trim();
    const useCache = !Array.isArray(history) || history.length === 0;
    const catalogVersion = (await sharedRedis.getCache('catalog:version')) || 'v0';
    const chatCacheKey = buildNormalizedChatCacheKey({
      catalogVersion,
      message: trimmedMsg,
      context,
    });

    if (useCache) {
      const cachedChat = await sharedRedis.getCache(chatCacheKey);
      if (cachedChat) {
        if (!clientClosed) {
          if (cachedChat.data?.reply) {
            writeSseEvent(res, 'delta', { text: cachedChat.data.reply });
          }
          writeSseEvent(res, 'done', {
            success: true,
            cached: true,
            ...cachedChat,
          });
        }
        return res.end();
      }
    }

    const assistantResult = await streamTravelAssistantChat({
      message: trimmedMsg,
      history,
      context,
      onDelta: (deltaText) => {
        if (!clientClosed && deltaText) {
          writeSseEvent(res, 'delta', { text: deltaText });
        }
      },
    });

    const payload = buildChatResponsePayload(assistantResult);
    if (useCache && assistantResult.aiPowered) {
      await sharedRedis.setCache(chatCacheKey, payload, 300);
    }

    if (!clientClosed) {
      writeSseEvent(res, 'done', {
        success: true,
        cached: false,
        ...payload,
      });
    }
    return res.end();
  } catch (error) {
    console.error('[Itinerary Service Stream] Lỗi tư vấn AI:', error);
    if (!clientClosed) {
      writeSseEvent(res, 'error', { message: error.message || 'Lỗi streaming AI' });
    }
    return res.end();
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
      title: customTitle,
      summary: customSummary,
      days: customDays,
      budgetBreakdown: customBreakdown,
    } = req.body;

    const daysCount = resolveDaysCount({ durationDays, startDate, endDate });
    const budgetCategory =
      rawCategory || resolveBudgetCategory(budget, daysCount);

    // Nếu client gửi kèm lịch trình đã sinh sẵn từ AI Chat -> lưu trực tiếp bản đó xuống MongoDB
    if (Array.isArray(customDays) && customDays.length > 0) {
      const normalizedDays = customDays.map((d, idx) => ({
        dayNumber: Number(d.dayNumber || idx + 1),
        theme: d.theme || `Ngày ${d.dayNumber || idx + 1}: ${d.title || destinationCity}`,
        activities: Array.isArray(d.activities)
          ? d.activities.map((a) => ({
              timeSlot: a.timeSlot || a.period || 'Hoạt động',
              activityType: a.activityType || 'attraction',
              name: a.name || a.activity || '',
              cost: Number(a.cost || a.costVnd || 0),
            }))
          : [],
      }));

      const newSaved = {
        id: `itin_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`,
        userId,
        title:
          customTitle ||
          `Lịch Trình Khám Phá ${destinationCity} ${daysCount}N${daysCount > 1 ? daysCount - 1 : 0}Đ`,
        summary: customSummary || '',
        aiPowered: true,
        modelUsed: 'gemini-chat-saved',
        destinationCity,
        durationDays: daysCount,
        startDate: startDate || new Date().toISOString().split('T')[0],
        endDate:
          endDate ||
          new Date(Date.now() + daysCount * 86400000).toISOString().split('T')[0],
        userBudget: budget ? Number(budget) : 0,
        budgetCategory,
        budgetBreakdown: customBreakdown || null,
        estimatedCost: budget ? Number(budget) : 0,
        currency: 'VND',
        hotelRecommendation: null,
        preferences,
        status: 'DRAFT',
        days: normalizedDays,
        createdAt: new Date().toISOString(),
      };

      const savedRecord = await saveItineraryRecord(newSaved);
      return res.status(201).json({
        success: true,
        message: 'Đã lưu lịch trình AI thành công.',
        cached: false,
        data: savedRecord,
      });
    }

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

// DELETE /itineraries/:id
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await deleteItineraryRecord(req.params.id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: 'Không tìm thấy lịch trình để xóa' });
    }
    res.json({ success: true, message: 'Đã xóa lịch trình.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
