const prisma = require('../config/database');

/**
 * Project Token authentication middleware
 * Protects the vault retrieval endpoint
 */
async function authenticateProject(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No project token provided.',
      });
    }

    const token = authHeader.split(' ')[1];

    const project = await prisma.project.findUnique({
      where: { project_token: token },
      select: {
        id: true,
        name: true,
        is_active: true,
        allowed_ips: true,
        project_api_keys: {
          select: {
            api_key_id: true,
            can_read: true,
          },
        },
      },
    });

    if (!project || !project.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Invalid project token or project is inactive.',
      });
    }

    // Optional: IP whitelist check
    if (project.allowed_ips) {
      try {
        const allowedIps = JSON.parse(project.allowed_ips);
        const clientIp = req.ip || req.connection.remoteAddress;
        if (allowedIps.length > 0 && !allowedIps.includes(clientIp.replace('::ffff:', ''))) {
          return res.status(403).json({
            success: false,
            message: 'IP not allowed for this project.',
          });
        }
      } catch (e) {
        // If allowed_ips is malformed JSON, skip IP check
      }
    }

    req.project = project;
    next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Authentication error.',
    });
  }
}

module.exports = { authenticateProject };