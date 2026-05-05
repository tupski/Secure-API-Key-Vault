const express = require('express');
const { body, validationResult } = require('express-validator');
const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

// All routes require admin authentication
router.use(authenticate);

// GET /api/projects/:projectId/keys - Get all keys assigned to a project
router.get('/', async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.project.findUnique({ where: { id: parseInt(projectId) } });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const accessRules = await prisma.projectApiKey.findMany({
      where: { project_id: parseInt(projectId) },
      include: {
        api_key: {
          select: {
            id: true,
            name: true,
            provider: true,
            last4: true,
            is_active: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Access rules retrieved.',
      data: accessRules,
    });
  } catch (err) {
    console.error('Get access rules error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
});

// POST /api/projects/:projectId/keys/assign - Assign API key to project
router.post(
  '/assign',
  [
    body('api_key_id').isInt(),
    body('can_read').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { projectId } = req.params;
      const { api_key_id, can_read = true } = req.body;

      const project = await prisma.project.findUnique({ where: { id: parseInt(projectId) } });
      if (!project) {
        return res.status(404).json({ success: false, message: 'Project not found.' });
      }

      const apiKey = await prisma.apiKey.findUnique({ where: { id: api_key_id } });
      if (!apiKey) {
        return res.status(404).json({ success: false, message: 'API key not found.' });
      }

      // Check if assignment already exists
      const existing = await prisma.projectApiKey.findUnique({
        where: {
          project_id_api_key_id: {
            project_id: parseInt(projectId),
            api_key_id,
          },
        },
      });

      if (existing) {
        return res.status(400).json({ success: false, message: 'API key already assigned to this project.' });
      }

      const accessRule = await prisma.projectApiKey.create({
        data: {
          project_id: parseInt(projectId),
          api_key_id,
          can_read,
        },
        include: {
          api_key: {
            select: {
              id: true,
              name: true,
              provider: true,
              last4: true,
              is_active: true,
            },
          },
        },
      });

      return res.status(201).json({
        success: true,
        message: 'API key assigned to project.',
        data: accessRule,
      });
    } catch (err) {
      console.error('Assign API key error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

// POST /api/projects/:projectId/keys/revoke - Revoke API key from project
router.post(
  '/revoke',
  [
    body('api_key_id').isInt(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { projectId } = req.params;
      const { api_key_id } = req.body;

      const project = await prisma.project.findUnique({ where: { id: parseInt(projectId) } });
      if (!project) {
        return res.status(404).json({ success: false, message: 'Project not found.' });
      }

      const existing = await prisma.projectApiKey.findUnique({
        where: {
          project_id_api_key_id: {
            project_id: parseInt(projectId),
            api_key_id,
          },
        },
      });

      if (!existing) {
        return res.status(404).json({ success: false, message: 'Access rule not found.' });
      }

      await prisma.projectApiKey.delete({
        where: { id: existing.id },
      });

      return res.json({
        success: true,
        message: 'API key revoked from project.',
      });
    } catch (err) {
      console.error('Revoke API key error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error.' });
    }
  }
);

module.exports = router;