import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageDef = protoLoader.loadSync(path.join(__dirname, '../../proto/users.proto'));
const proto = grpc.loadPackageDefinition(packageDef).users.v1;

const address = process.env.GRPC_ADDRESS ?? '127.0.0.1:50051';
const id = process.argv[2];
const limit = Number.parseInt(process.argv[3] ?? '20', 10);
const client = new proto.UsersService(address, grpc.credentials.createInsecure());

const timeout = setTimeout(() => {
  console.error('gRPC request timed out');
  process.exit(1);
}, 5000);

if (id) {
  client.GetUser({ id }, (err, user) => {
    clearTimeout(timeout);
    if (err) {
      console.error(err.message);
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify(user, null, 2));
  });
} else {
  client.ListUsers({ limit: Number.isInteger(limit) ? limit : 20 }, (err, response) => {
    clearTimeout(timeout);
    if (err) {
      console.error(err.message);
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify(response.users, null, 2));
  });
}
