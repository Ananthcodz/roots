import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3002),
  AUTH_PORT: Joi.number().default(3002),
  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),
  JWT_SECRET: Joi.string().min(32).required(),
  AUTH_DB_HOST: Joi.string().default('localhost'),
  AUTH_DB_PORT: Joi.number().default(5432),
  AUTH_DB_USERNAME: Joi.string().required(),
  AUTH_DB_PASSWORD: Joi.string().required(),
  AUTH_DB_NAME: Joi.string().required(),
  RABBITMQ_URL: Joi.string().uri().required(),
  SMTP_HOST: Joi.string().default('smtp.ethereal.email'),
  SMTP_PORT: Joi.number().default(587),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASS: Joi.string().allow('').default(''),
  SMTP_FROM: Joi.string().default('noreply@roots.app'),
  APP_URL: Joi.string().uri().default('http://localhost:5173'),
  GOOGLE_CLIENT_ID: Joi.string().allow('').default(''),
  GOOGLE_CLIENT_SECRET: Joi.string().allow('').default(''),
});
