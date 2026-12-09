import { config } from './config/env.js';
import { env } from './config/env.js';
import { createPool } from './db/pool.js';
import { AuthController } from './controllers/auth.controller.js';
import { AvatarController } from './controllers/avatar.controller.js';
import { UsersController } from './controllers/users.controller.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { apiRateLimit, authRateLimit, corsPolicy, securityHeaders, verifyOrigin } from './middleware/security.js';
import { createImageUpload } from './middleware/upload.js';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository.js';
import { UsersRepository } from './repositories/users.repository.js';
import { AuthService } from './services/auth.service.js';
import { AvatarService } from './services/avatar.service.js';
import { GithubOAuthClient } from './services/github-oauth.client.js';
import { ImageService } from './services/image.service.js';
import { TokenService } from './services/token.service.js';
import { UsersService } from './services/users.service.js';
import { LocalDiskStorage } from './storage/local-disk.storage.js';
import { S3Storage } from './storage/s3.storage.js';
import { createRedis } from './redis.js';
import { createPrisma } from './db/prisma.js';
import { UserCache } from './cache/user-cache.js';
import { EventStore } from './events/event-store.js';
import { UsersQueryService } from './cqrs/users-query.service.js';
import { UsersCommandService } from './cqrs/users-command.service.js';
import { EventsRepository } from './repositories/events.repository.js';

// Pick the storage implementation from config. Both have the same methods (put/get/delete/...).
function createStorage(uploads) {
  if (uploads.driver === 's3') return new S3Storage(config.s3);
  return new LocalDiskStorage({ dir: uploads.localDir, publicBaseUrl: uploads.publicBaseUrl });
}

// Composition root. `overrides` lets tests swap pieces (fake hasher, fake GitHub fetch, ...).
export function createContainer(overrides = {}) {
   const prisma = overrides.prisma ?? createPrisma();
  const pool = overrides.pool ?? createPool();
  const redis = overrides.redis ?? createRedis();
  const usersRepository = overrides.usersRepository ?? new UsersRepository(prisma);
  const refreshTokensRepository = overrides.refreshTokensRepository ?? new RefreshTokensRepository(redis);
  const eventsRepository = overrides.eventsRepository ?? new EventsRepository(prisma);

  const usersService =
    overrides.usersService ??
    new UsersService(usersRepository,eventsRepository, { hash: overrides.hashPassword, verify: overrides.verifyPassword });
  const tokenService = new TokenService(refreshTokensRepository,redis, { ...config.auth, ...overrides.auth });
  const authService = new AuthService(usersService, tokenService);
  const githubClient = new GithubOAuthClient({ ...config.github, ...overrides.github }, { fetch: overrides.fetch });

  const uploads = { ...config.uploads, ...overrides.uploads };
  const storage = overrides.storage ?? createStorage(uploads);
  const avatarService = new AvatarService(usersService, new ImageService(), storage, { maxBytes: uploads.maxBytes });

  const security = { ...config.security, ...overrides.security };

   const userCache = new UserCache(redis, { ttlSeconds: config.cacheUserTtlSeconds });
  const eventStore = new EventStore(prisma);
  const usersQueryService = new UsersQueryService(usersRepository, userCache);
  const usersCommandService = new UsersCommandService(usersRepository, eventStore, userCache, {});

  return {
    usersQueryService,
    usersCommandService,
     prisma,
    pool,
    redis,
    usersRepository,
    refreshTokensRepository,
    usersService,
    tokenService,
    authService,
    githubClient,
    authenticate: createAuthenticate(tokenService),
    usersController: new UsersController(usersService,usersQueryService,usersCommandService),
    authController: new AuthController(authService, usersService, githubClient),
    storage,
    uploads,
    avatarService,
    avatarController: new AvatarController(avatarService),
    avatarUpload: createImageUpload({ fieldName: 'avatar', maxBytes: uploads.maxBytes }),
    // ── 2.5 security middleware (created here so tests can use tiny limits) ──
    security,
    securityHeaders: securityHeaders(),
    corsPolicy: corsPolicy(security.corsOrigins),
    verifyOrigin: verifyOrigin(security.corsOrigins),
    apiRateLimit: apiRateLimit(security.apiRateLimit),
    authRateLimit: authRateLimit(security.authRateLimit),
    ...overrides
  };
}