import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  GATEWAY_PORT: Joi.number().default(3000),
  JWT_SECRET: Joi.string().min(32).required(),
  INTERNAL_SECRET: Joi.string().min(16).required(),
  AUTH_SERVICE_URL: Joi.string().uri().required(),
  USER_SERVICE_URL: Joi.string().uri().required(),
  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),
});
