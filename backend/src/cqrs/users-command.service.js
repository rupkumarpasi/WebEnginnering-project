import { stripHash } from "./users-query.service.js";

export class UsersCommandService {
  constructor(usersRepository, eventStore, userCache, usersServiceDeps) {
    // Reuse hashing / validation from your existing UsersService, or wrap it.
    this.users = usersRepository;
    this.events = eventStore;
    this.cache = userCache;
    // ...
  }

  async update(id, changes) {
    const user = await this.users.update(id, changes); // existing rules
    await this.events.append({
      type: 'UserUpdated',
      aggregateId: id,
      payload: { changes: Object.keys(changes) },
    });
    await this.cache.invalidate(id);
    return stripHash({user,cache:true});
  }

  async remove(id) {
    await this.users.delete(id);
    await this.events.append({
      type: 'UserDeleted',
      aggregateId: id,
      payload: {},
    });
    await this.cache.invalidate(id);
  }

  // create / changeRole / changePassword follow the same pattern
}