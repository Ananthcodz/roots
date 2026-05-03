import { registerAs } from '@nestjs/config';

export default registerAs('gateway', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
  internalSecret: process.env.INTERNAL_SECRET ?? '',
  services: {
    auth: process.env.AUTH_SERVICE_URL ?? 'http://localhost:3002',
    user: process.env.USER_SERVICE_URL ?? 'http://localhost:3001',
  },
}));
