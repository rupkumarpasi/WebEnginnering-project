// src/cqrs/users-query.service.js

export const stripHash = ({ passwordHash, ...user }) => user;
export class UsersQueryService {
  constructor(usersRepository, userCache) {
    this.users = usersRepository;
    this.cache = userCache;
  }

  async getById(id) {
    const cached = await this.cache.get(id);
    if (cached) {
      cached._cache = 'HIT'; // only for learning / response header — strip in production if you prefer
      return cached;
    }
   
    const user = await this.users.findById(id);
    if (!user) return null;
    const publicUser = stripHash(user); // same as toPublicUser
    await this.cache.set(publicUser);
    return { ...publicUser, _cache: 'MISS' };
  }

  async list({ limit = 20 } = {}) {
    const requestedLimit = Number(limit);
    const safeLimit = Number.isInteger(requestedLimit)
      ? Math.min(100, Math.max(1, requestedLimit))
      : 20;
    const users = await this.users.findAll();
    return {
      data: users
        .slice(0, safeLimit)
        .map((user) => stripHash(user)),
    };
  }
}