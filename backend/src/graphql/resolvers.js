import { can } from '../auth/policies.js';
import { forbidden, unauthorized } from '../utils/http-error.js';

export function createResolvers({ usersQueryService }) {
  return {
    Query: {
      user: async (_parent, { id }, ctx) => {
        requireAuth(ctx);
        if (!can(ctx.user, 'users:read', { id })) {
          throw forbidden();
        }
        const user = await usersQueryService.getById(id);
        if (!user) return null;
        console.log("user",user);
        const { _cache, passwordHash, ...publicUser } = user;
        return publicUser;
      },
      users: async (_parent, { limit }, ctx) => {
        requireAuth(ctx);
        if (ctx.user.role !== 'admin') {
          throw forbidden('Requires role: admin');
        }
        const page = await usersQueryService.list({ limit });
        return page.data ?? page;
      },
    },
  };
}

function requireAuth(ctx) {
  if (!ctx.user) {
    throw unauthorized('Missing Bearer access token');
  }
}