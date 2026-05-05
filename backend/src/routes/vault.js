const express = require('express');
const rateLimit = require('express-rate-limit');
const prisma = require('../config/database');
const { authenticateProject } = require('../middleware/projectAuth');
const { decrypt } = require('../utils/crypto');

const router = express.Router();

// Rate limiter: 30 requests per minute per project token
const vaultLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Rate limit by project token (extracted from Authorization header)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.split(' ')[1];
    }
    return req.ip;
  },
  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again later.',
    });
  },
});

// Apply rate limiter and project authentication
router.use(vaultLimiter);
router.use(authenticateProject);

// GET /api/vault/keys/:keyName
router.get('/keys/:keyName', async (req, res) => {
  try {
    const { keyName } = req.params;
    const project = req.project;

    // Find the API key by name
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        name: keyName,
        is_active: true,
      },
    });

    // Check if API key exists
    if (!apiKey) {
      // Log failed attempt
      await prisma.auditLog.create({
        data: {
          project_id: project.id,
          api_key_id: -1, // placeholder since we don't have a valid key
          endpoint: `/api/vault/keys/${keyName}`,
          request_ip: req.ip || req.connection.remoteAddress,
          user_agent: req.headers['user-agent'] || null,
          status: 'failed',
          message: `API key "${keyName}" not found`,
        },
      });

      return res.status(404).json({
        success: false,
        message: `API key "${keyName}" not found.`,
      });
    }

    // Check if this project has access to this API key
    const accessRule = project.project_api_keys.find(
      (pak) => pak.api_key_id === apiKey.id
    );

    if (!accessRule) {
      // Check if there's a non-read access rule
      const hasAccess = await prisma.projectApiKey.findFirst({
        where: {
          project_id: project.id,
          api_key_id: apiKey.id,
        },
      });

      // Log failed attempt
      await prisma.auditLog.create({
        data: {
          project_id: project.id,
          api_key_id: apiKey.id,
          endpoint: `/api/vault/keys/${keyName}`,
          request_ip: req.ip || req.connection.remoteAddress,
          user_agent: req.headers['user-agent'] || null,
          status: 'failed',
          message: `Project "${project.name}" does not have access to API key "${keyName}"`,
        },
      });

      return res.status(403).json({
        success: false,
        message: `Project "${project.name}" does not have access to API key "${keyName}".`,
      });
    }

    // Decrypt the API key
    const decryptedKey = decrypt(apiKey.encrypted_key);

    // Log successful retrieval
    await prisma.auditLog.create({
      data: {
        project_id: project.id,
        api_key_id: apiKey.id,
        endpoint: `/api/vault/keys/${keyName}`,
        request_ip: req.ip || req.connection.remoteAddress,
        user_agent: req.headers['user-agent'] || null,
        status: 'success',
        message: `API key "${keyName}" retrieved by project "${project.name}"`,
      },
    });

    return res.json({
      success: true,
      message: 'API key retrieved.',
      data: {
        name: apiKey.name,
        provider: apiKey.provider,
        apiKey: decryptedKey,
      },
    });
  } catch (err) {
    console.error('Vault retrieval error:', err);

    // Log error if we have project context
    if (req.project) {
      await prisma.auditLog.create({
        data: {
          project_id: req.project.id,
          api_key_id: -1,
          endpoint: `/api/vault/keys/${req.params.keyName}`,
          request_ip: req.ip || req.connection.remoteAddress,
          user_agent: req.headers['user-agent'] || null,
          status: 'failed',
          message: `Internal error: ${err.message}`,
        },
      }).catch(() => {});
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error.',
    });
  }
});

module.exports = router;