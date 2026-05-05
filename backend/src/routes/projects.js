const express = require('express');
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// All routes require admin authentication
router.use(authenticate);

// GET /api/projects
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          project_token: true,
          allowed_ips: true,
          is_active: true,
          created_at: true,
          updated_at: true,
          created_by_user: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      prisma.project.count({ where }),
    ]);

    return res.json({
      success: true,
      message: 'Projects retrieved.',
      data: {
        items: projects,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (err) {
    console.error('Get projects error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// POST /api/projects
router.post(
  '/',
  [
    body('name').notEmpty().trim(),
    body('description').optional(),
    body('allowed_ips').optional(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { name, description, allowed_ips } = req.body;

      // Generate a random project token
      const project_token = 'pv_' + crypto.randomBytes(32).toString('hex');

      const project = await prisma.project.create({
        data: {
          name,
          description: description || null,
          project_token,
          allowed_ips: allowed_ips || null,
          created_by: req.user.id,
        },
        select: {
          id: true,
          name: true,
          description: true,
          project_token: true,
          allowed_ips: true,
          is_active: true,
          created_at: true,
        },
      });

      return res.status(201).json({
        success: true,
        message: 'Project created.',
        data: project,
      });
    } catch (err) {
      console.error('Create project error:', err);
      if (err.code === 'P2002') {
        return res.status(400).json({ success: false, message: 'Project token conflict. Please try again.' });
      }
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

// GET /api/projects/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        name: true,
        description: true,
        project_token: true,
        allowed_ips: true,
        is_active: true,
        created_at: true,
        updated_at: true,
        created_by_user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    return res.json({
      success: true,
      message: 'Project retrieved.',
      data: project,
    });
  } catch (err) {
    console.error('Get project error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// PUT /api/projects/:id
router.put(
  '/:id',
  [
    body('name').optional().trim(),
    body('description').optional(),
    body('allowed_ips').optional(),
    body('is_active').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { id } = req.params;
      const { name, description, allowed_ips, is_active } = req.body;

      const existing = await prisma.project.findUnique({ where: { id: parseInt(id) } });
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Project not found.' });
      }

      const data = {};
      if (name !== undefined) data.name = name;
      if (description !== undefined) data.description = description;
      if (allowed_ips !== undefined) data.allowed_ips = allowed_ips;
      if (is_active !== undefined) data.is_active = is_active;

      const updated = await prisma.project.update({
        where: { id: parseInt(id) },
        data,
        select: {
          id: true,
          name: true,
          description: true,
          project_token: true,
          allowed_ips: true,
          is_active: true,
          created_at: true,
          updated_at: true,
        },
      });

      return res.json({
        success: true,
        message: 'Project updated.',
        data: updated,
      });
    } catch (err) {
      console.error('Update project error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

// DELETE /api/projects/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await prisma.project.findUnique({ where: { id: parseInt(id) } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    await prisma.project.delete({ where: { id: parseInt(id) } });

    return res.json({ success: true, message: 'Project deleted.' });
  } catch (err) {
    console.error('Delete project error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

module.exports = router;