import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, bearer, buildTestApp, loginAs, registerAs, SITA } from '../helpers.js';

describe('GraphQL users API', () => {
  let app;
  let admin;
  let sita;

  beforeEach(async () => {
    ({ app } = await buildTestApp());
    admin = await loginAs(app, ADMIN);
    sita = await registerAs(app, SITA);
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/graphql').send({
      query: '{ users { id email } }',
    });

    expect(res.status).toBe(401);
  });

  it('allows an admin to list users', async () => {
    const res = await request(app)
      .post('/graphql')
      .set(bearer(admin.token))
      .send({ query: '{ users(limit: 5) { id email role } }' });

    expect(res.status).toBe(200);
    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.users).toHaveLength(2);
  });

  it('allows a customer to read only their own user', async () => {
    const own = await request(app)
      .post('/graphql')
      .set(bearer(sita.token))
      .send({ query: `{ user(id: "${sita.user.id}") { id email } }` });

    expect(own.status).toBe(200);
    expect(own.body.errors).toBeUndefined();
    expect(own.body.data.user.email).toBe(SITA.email);

    const other = await request(app)
      .post('/graphql')
      .set(bearer(sita.token))
      .send({ query: `{ user(id: "${admin.user.id}") { id email } }` });

    expect(other.status).toBe(200);
    expect(other.body.errors?.[0]?.message).toBe('You are not allowed to perform this action');
  });

  it('forbids customers from listing users', async () => {
    const res = await request(app)
      .post('/graphql')
      .set(bearer(sita.token))
      .send({ query: '{ users { id email } }' });

    expect(res.status).toBe(200);
    expect(res.body.errors?.[0]?.message).toBe('Requires role: admin');
  });
});
