const express = require('express');
const { body, param, validationResult } = require('express-validator');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { encrypt, decrypt, getLast4 } = require('../utils/crypto');

const router = express.Router();

// All routes require admin authentication
router.use(authenticate);

// GET /api/api-keys
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { provider: { contains: search } },
        { last4: { contains: search } },
      ];
    }

    const [apiKeys, total] = await Promise.all([
      prisma.apiKey.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          provider: true,
          last4: true,
          notes: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          created_by_user: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      prisma.apiKey.count({ where }),
    ]);

    return res.json({
      success: true,
      message: 'API keys retrieved.',
      data: {
        items: apiKeys,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (err) {
    console.error('Get API keys error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// POST /api/api-keys
router.post(
  '/',
  [
    body('name').notEmpty().trim(),
    body('provider').notEmpty().trim(),
    body('apiKey').notEmpty().trim(),
    body('notes').optional(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { name, provider, apiKey, notes } = req.body;

      const encrypted_key = encrypt(apiKey);
      const last4 = getLast4(apiKey);

      const apiKeyRecord = await prisma.apiKey.create({
        data: {
          name,
          provider,
          encrypted_key,
          last4,
          notes: notes || null,
          created_by: req.user.id,
        },
        select: {
          id: true,
          name: true,
          provider: true,
          last4: true,
          notes: true,
          is_active: true,
          created_at: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: 'API key created.',
        data: apiKeyRecord,
      });
    } catch (err) {
      console.error('Create API key error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

// GET /api/api-keys/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const apiKey = await prisma.apiKey.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        name: true,
        provider: true,
        last4: true,
        notes: true,
        is_active: true,
        created_at: true,
        updated_at: true,
        created_by_user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!apiKey) {
      return res.status(404).json({ success: false, message: 'API key not found.' });
    }

    return res.json({
      success: true,
      message: 'API key retrieved.',
      data: apiKey,
    });
  } catch (err) {
    console.error('Get API key error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// PUT /api/api-keys/:id
router.put(
  '/:id',
  [
    body('name').optional().trim(),
    body('provider').optional().trim(),
    body('apiKey').optional().trim(),
    body('notes').optional(),
    body('is_active').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { id } = req.params;
      const { name, provider, apiKey, notes, is_active } = req.body;

      const existing = await prisma.apiKey.findUnique({ where: { id: parseInt(id) } });
      if (!existing) {
        return res.status(404).json({ success: false, message: 'API key not found.' });
      }

      const data = {};
      if (name !== undefined) data.name = name;
      if (provider !== undefined) data.provider = provider;
      if (notes !== undefined) data.notes = notes;
      if (is_active !== undefined) data.is_active = is_active;
      if (apiKey) {
        data.encrypted_key = encrypt(apiKey);
        data.last4 = getLast4(apiKey);
      }

      const updated = await prisma.apiKey.update({
        where: { id: parseInt(id) },
        data,
        select: {
          id: true,
          name: true,
          provider: true,
          last4: true,
          notes: true,
          is_active: true,
          created_at: true,
          updated_at: true,
        },
      });

      return res.json({
        success: true,
        message: 'API key updated.',
        data: updated,
      });
    } catch (err) {
      console.error('Update API key error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

// DELETE /api/api-keys/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.apiKey.findUnique({ where: { id: parseInt(id) } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'API key not found.' });
    }

    await prisma.apiKey.delete({ where: { id: parseInt(id) } });

    return res.json({ success: true, message: 'API key deleted.' });
  } catch (err) {
    console.error('Delete API key error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// POST /api/api-keys/:id/reveal - Decrypt and return the raw API key
router.post('/:id/reveal', async (req, res) => {
  try {
    const { id } = req.params;

    const apiKey = await prisma.apiKey.findUnique({
      where: { id: parseInt(id) },
      select: { id: true, name: true, encrypted_key: true },
    });

    if (!apiKey) {
      return res.status(404).json({ success: false, message: 'API key not found.' });
    }

    const decrypted = decrypt(apiKey.encrypted_key);

    return res.json({
      success: true,
      message: 'API key revealed.',
      data: { id: apiKey.id, name: apiKey.name, apiKey: decrypted },
    });
  } catch (err) {
    console.error('Reveal API key error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

module.exports = router;
