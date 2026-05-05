require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/auth');
const apiKeyRoutes = require('./routes/apiKeys');
const projectRoutes = require('./routes/projects');
const accessRuleRoutes = require('./routes/accessRules');
const auditLogRoutes = require('./routes/auditLogs');
const vaultRoutes = require('./routes/vault');

const app = express();
const PORT = process.env.PORT || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// Security middleware
app.use(helmet());
app.use(cors({
  origin: CORS_ORIGIN.split(',').map(s => s.trim()),
  credentials: true,
}));
app.use(express.json());

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Secure API Key Vault is running.' });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/keys', accessRuleRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/vault', vaultRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found.`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error.',
  });
});

app.listen(PORT, () => {
  console.log(`Secure API Key Vault backend running on port ${PORT}`);
});

module.exports = app;