import { buildSchema } from 'graphql';
import { createResolvers } from './resolvers.js';

export const typeDefs = /* GraphQL */ `
  type User {
    id: ID!
    firstName: String!
    lastName: String!
    email: String!
    role: String!
  }

  type Query {
    user(id: ID!): User
    users(limit: Int = 20): [User!]!
  }
`;

export function createGraphqlSchema({ usersQueryService }) {
  const resolvers = createResolvers({ usersQueryService });
  const schema = buildSchema(typeDefs);
  const queryFields = schema.getQueryType().getFields();

  queryFields.user.resolve = resolvers.Query.user;
  queryFields.users.resolve = resolvers.Query.users;

  return schema;
}