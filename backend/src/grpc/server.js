import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContainer } from '../container.js';
import { migrate } from '../db/migrate.js';
import { bootstrapAdmin } from '../data/bootstrap-admin.js';
import { config } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageDef = protoLoader.loadSync(path.join(__dirname, '../../proto/users.proto'));
const proto = grpc.loadPackageDefinition(packageDef).users.v1;

export function createServer({ usersQueryService }) {
  const server = new grpc.Server();
  server.addService(proto.UsersService.service, {
    GetUser: async (call, cb) => {
      try {
        const id = call.request.id?.trim();
        if (!id) {
          return cb({ code: grpc.status.INVALID_ARGUMENT, message: 'id is required' });
        }

        const user = await usersQueryService.getById(id);
        if (!user) return cb({ code: grpc.status.NOT_FOUND, message: 'Not found' });
        cb(null, {
          id: user.id,
          first_name: user.firstName,
          last_name: user.lastName,
          email: user.email,
          role: user.role,
        });
      } catch (err) {
        cb({ code: grpc.status.INTERNAL, message: err.message });
      }
    },
    ListUsers: async (call, cb) => {
      try {
        const page = await usersQueryService.list({ limit: call.request.limit || 20 });
        const users = (page.data ?? page).map((u) => ({
          id: u.id,
          first_name: u.firstName,
          last_name: u.lastName,
          email: u.email,
          role: u.role,
        }));
        cb(null, { users });
      } catch (err) {
        cb({ code: grpc.status.INTERNAL, message: err.message });
      }
    },
  });
  return server;
}

const isMainModule = process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const container = createContainer();
  await migrate(container.pool);
  await bootstrapAdmin(container.usersService, config.admin);

  const grpcServer = createServer({
    usersQueryService: container.usersQueryService,
  });
  const port = process.env.GRPC_PORT ?? '50051';
  const address = `0.0.0.0:${port}`;

  grpcServer.bindAsync(address, grpc.ServerCredentials.createInsecure(), (err, boundPort) => {
    if (err) {
      console.error('Failed to start gRPC server:', err);
      process.exitCode = 1;
      return;
    }
    grpcServer.start();
    console.log(`gRPC users service on ${address} (port ${boundPort})`);
  });

  async function shutdown() {
    grpcServer.tryShutdown(async () => {
      await container.pool.end();
      await container.redis.quit();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}