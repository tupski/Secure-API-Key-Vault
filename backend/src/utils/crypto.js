const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

function getMasterKey() {
  const key = process.env.MASTER_KEY;
  if (!key || key === 'CHANGE_THIS_TO_32_BYTE_SECRET') {
    throw new Error('MASTER_KEY environment variable is not set or unchanged from default');
  }
  // Ensure the key is exactly 32 bytes for AES-256
  return Buffer.from(key.padEnd(32, '0').slice(0, 32), 'utf8');
}

/**
 * Encrypt a plaintext API key using AES-256-GCM
 * @param {string} plaintext
 * @returns {string} hex-encoded ciphertext (iv + authTag + encrypted)
 */
function encrypt(plaintext) {
  const key = getMasterKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  // Return: iv (hex) + authTag (hex) + encrypted (hex)
  return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
}

/**
 * Decrypt a ciphertext produced by encrypt()
 * @param {string} ciphertext - hex-encoded (iv:authTag:encrypted)
 * @returns {string} plaintext
 */
function decrypt(ciphertext) {
  const key = getMasterKey();
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid ciphertext format');
  }

  const iv = Buffer.from(parts[0], 'hex');
  const authTag = Buffer.from(parts[1], 'hex');
  const encrypted = parts[2];

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Get last 4 characters of a plaintext key for display
 * @param {string} key
 * @returns {string}
 */
function getLast4(key) {
  return key.slice(-4);
}

module.exports = { encrypt, decrypt, getLast4 };