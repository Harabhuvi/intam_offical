/**
 * Google Secret Manager loader — production bootstrap.
 *
 * In production on Cloud Run, this module resolves any environment variable
 * whose value starts with "sm://" as a Secret Manager secret reference and
 * injects the resolved secret value back into process.env before the
 * application initialises.
 *
 * Example Cloud Run environment variable:
 *   DB_PASSWORD=sm://my-project/db-password          → latest version
 *   JWT_SECRET=sm://my-project/jwt-secret/5          → specific version
 *
 * Usage: Call resolveSecrets() early in main.ts before NestFactory.create().
 *
 * Local development: Set real values in .env — the sm:// prefix is never used
 * locally. The @google-cloud/secret-manager package is a devDependency and is
 * NOT bundled unless process.env.NODE_ENV is 'production'.
 *
 * Cloud Run authentication: The Cloud Run service account must have the
 * "Secret Manager Secret Accessor" IAM role on each referenced secret.
 * No credentials file is needed — ADC (Application Default Credentials) is
 * used automatically inside Cloud Run.
 */

/** Pattern: sm://<project>/<secret-name>[/<version>] */
const SM_PREFIX = 'sm://';

/**
 * Resolves all sm:// references in process.env.
 * No-op when NODE_ENV !== 'production' or no sm:// vars are present.
 */
export async function resolveSecrets(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') return;

  const smVars = Object.entries(process.env).filter(
    ([, v]) => typeof v === 'string' && v.startsWith(SM_PREFIX),
  );
  if (smVars.length === 0) return;

  // Lazily require — avoids bundling the SDK in non-production builds.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { SecretManagerServiceClient } = require('@google-cloud/secret-manager');
  const client = new SecretManagerServiceClient();

  await Promise.all(
    smVars.map(async ([key, ref]) => {
      // ref format: sm://project/secret or sm://project/secret/version
      const parts   = (ref as string).slice(SM_PREFIX.length).split('/');
      const project = parts[0];
      const secret  = parts[1];
      const version = parts[2] ?? 'latest';

      const name    = `projects/${project}/secrets/${secret}/versions/${version}`;
      const [resp]  = await client.accessSecretVersion({ name });
      const payload = resp.payload?.data;

      if (!payload) {
        throw new Error(`[SecretManager] Secret "${name}" returned empty payload.`);
      }

      process.env[key] = Buffer.isBuffer(payload)
        ? payload.toString('utf8')
        : (payload as Uint8Array).toString();

      // Log key resolved (never log the value)
      process.stdout.write(`[SecretManager] Resolved ${key} from ${name}\n`);
    }),
  );
}
