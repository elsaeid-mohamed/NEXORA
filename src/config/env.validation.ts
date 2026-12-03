const requiredKeys = [
  'MONGO_URI',
  'REDIS_URL',
  'ACCESS_TOKEN_SECRET',
  'REFRESH_TOKEN_SECRET',
  'ENCRYPTION_KEY',
  'EMAIL_USER',
  'EMAIL_PASS',
  'CLOUD_NAME',
  'API_KEY',
  'API_SECRET',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
];

export function validateEnv(config: Record<string, unknown>) {
  const missing = requiredKeys.filter((key) => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  if (!/^[0-9a-fA-F]{64}$/.test(String(config.ENCRYPTION_KEY))) {
    throw new Error('ENCRYPTION_KEY must be a 64 character hex string');
  }
  return config;
}
