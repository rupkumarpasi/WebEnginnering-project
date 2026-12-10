import { createHandler } from 'graphql-http/lib/use/express';

export function mountGraphql(app, { schema, contextFromReq, authenticate }) {
  app.all(
    '/graphql',
    authenticate,
    createHandler({
      schema,
      context: (req) => contextFromReq(req.raw),
    }),
  );
}