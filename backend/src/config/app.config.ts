import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv:   process.env.NODE_ENV     ?? 'development',
  port:      Number.parseInt(process.env.PORT ?? '4000', 10),
  apiPrefix: process.env.API_PREFIX   ?? 'api/v1',

  database: {
    host:     process.env.DB_HOST     ?? 'localhost',
    port:     Number.parseInt(process.env.DB_PORT ?? '5432', 10),
    name:     process.env.DB_NAME     ?? 'intam_db',
    username: process.env.DB_USER     ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    sync:     process.env.DB_SYNC === 'true',
    logging:  process.env.DB_LOGGING  !== 'false',
  },

  jwt: {
    secret:         process.env.JWT_SECRET         ?? 'secret',
    expiresIn:      process.env.JWT_EXPIRES_IN     ?? '15m',
    refreshSecret:  process.env.JWT_REFRESH_SECRET ?? 'refresh-secret',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
  },

  mail: {
    host:     process.env.MAIL_HOST     ?? 'smtp.gmail.com',
    port:     Number.parseInt(process.env.MAIL_PORT ?? '587', 10),
    user:     process.env.MAIL_USER     ?? '',
    password: process.env.MAIL_PASSWORD ?? '',
    from:     process.env.MAIL_FROM     ?? 'no-reply@intamsolutions.com',
  },

  upload: {
    dir:         process.env.UPLOAD_DIR    ?? './uploads',
    maxFileSize: Number.parseInt(process.env.MAX_FILE_SIZE ?? '10485760', 10),
  },

  cors: {
    origins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','),
  },
}));
