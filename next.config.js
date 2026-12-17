import { withSerwist } from '@serwist/turbopack';
import i18nConfig from './next-i18next.config.js';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

const jiti = createJiti(fileURLToPath(import.meta.url));

/** @type {typeof import('./src/utils/env')} */
const envUtils = await jiti.import('./src/utils/env');
const { parseEnvBoolean } = envUtils;

/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await jiti.import('./src/env');

const buildId = process.env.NEXT_BUILD_ID;

/** @type {import("next").NextConfig} */
const nextConfig = {
  basePath: process.env.NEXT_PUBLIC_APP_BASE_PATH || undefined,
  /**
   * Inline NEXTAUTH_URL into the client bundle so next-auth's browser client can
   * derive its API basePath (e.g. `/splitprointegration/api/auth`). Without it the
   * client falls back to root-relative `/api/auth`, which routes to the wrong app
   * when several apps share a hostname behind different base paths. The value is a
   * public URL, not a secret. Only set when the build provides it.
   */
  ...(process.env.NEXTAUTH_URL ? { env: { NEXTAUTH_URL: process.env.NEXTAUTH_URL } } : {}),
  reactStrictMode: true,
  reactCompiler: true,
  output: parseEnvBoolean(process.env.DOCKER_OUTPUT) ? 'standalone' : undefined,
  /** Reproducible builds, such as the Nix package, pass a build ID derived from the source. Otherwise Next.js picks a random one. */
  ...(buildId ? { generateBuildId: () => buildId } : {}),
  transpilePackages: ['@t3-oss/env-nextjs', '@t3-oss/env-core'],
  /**
   * If you are using `appDir` then you must comment the below `i18n` config out.
   *
   * @see https://github.com/vercel/next.js/issues/41980
   */
  i18n: i18nConfig.i18n,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
};

export default withSerwist(nextConfig);
