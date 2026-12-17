import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

// On App Engine the MongoDB password lives in Secret Manager, not in app.yaml:
// prod-env.yaml sets MONGODB_PASSWORD_SECRET to the secret version's name, and
// the app's service account may read only that secret. Locally `op run` sets
// MONGODB_PASSWORD itself, which wins.
export async function loadMongoPassword({ env = process.env, client } = {}) {
  if (env.MONGODB_PASSWORD || !env.MONGODB_PASSWORD_SECRET) return;

  client ??= new SecretManagerServiceClient();
  const [version] = await client.accessSecretVersion({ name: env.MONGODB_PASSWORD_SECRET });
  env.MONGODB_PASSWORD = version.payload.data.toString('utf8').trim();
}
