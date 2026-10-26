import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '../../..');

describe('Single-Hoster Unified Deployment Invariants (1–2 Day Free Test + Hostinger MVP Preservation)', () => {
  it('Root Dockerfile bundles Next.js 16 Standalone + PHP 8.4-FPM + MariaDB + Nginx for Single-Domain hosting', () => {
    const dockerfilePath = path.join(projectRoot, 'Dockerfile');
    assert.ok(fs.existsSync(dockerfilePath), 'Root Dockerfile must exist');

    const content = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(content.includes('NEXT_STANDALONE=true'), 'Root Dockerfile must build Next.js in standalone mode');
    assert.ok(content.includes('NEXT_PUBLIC_API_URL=/api/v1'), 'Root Dockerfile must configure single-domain relative /api/v1 URL');
    assert.ok(content.includes('NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true'), 'Root Dockerfile must enable Google Auth in production builds');
    assert.ok(content.includes('NEXT_PUBLIC_GOOGLE_CLIENT_ID='), 'Root Dockerfile must configure NEXT_PUBLIC_GOOGLE_CLIENT_ID');
    assert.ok(content.includes('mariadb-server'), 'Root Dockerfile must include embedded MariaDB/MySQL server for single-container free hosts');
    assert.ok(content.includes('nginx'), 'Root Dockerfile must include Nginx single-domain reverse proxy');
    assert.ok(content.includes('knzin-entrypoint.sh'), 'Root Dockerfile must invoke unified entrypoint script');
  });

  it('deploy/single-hoster/nginx-unified.conf routes /api, /sanctum, /up, and /storage to Laravel and / to Next.js', () => {
    const nginxPath = path.join(projectRoot, 'deploy/single-hoster/nginx-unified.conf');
    assert.ok(fs.existsSync(nginxPath), 'deploy/single-hoster/nginx-unified.conf must exist');

    const content = fs.readFileSync(nginxPath, 'utf8');
    assert.ok(content.includes('location ~ ^/(api|sanctum|up)(/|$)'), 'Nginx must route /api, /sanctum, and /up to Laravel');
    assert.ok(content.includes('location ^~ /storage/'), 'Nginx must serve /storage/ from Laravel public storage');
    assert.ok(content.includes('proxy_pass http://127.0.0.1:3000;'), 'Nginx must proxy frontend routes to Next.js on 127.0.0.1:3000');
    assert.ok(content.includes('fastcgi_pass 127.0.0.1:9000;'), 'Nginx must pass PHP execution to PHP-FPM on 127.0.0.1:9000');
  });

  it('deploy/single-hoster/entrypoint.sh initializes MariaDB, runs migrations, seeds test data, and starts all services', () => {
    const entrypointPath = path.join(projectRoot, 'deploy/single-hoster/entrypoint.sh');
    assert.ok(fs.existsSync(entrypointPath), 'deploy/single-hoster/entrypoint.sh must exist');

    const content = fs.readFileSync(entrypointPath, 'utf8');
    assert.ok(content.includes('mysqld_safe'), 'Entrypoint must start embedded MariaDB when DB_HOST is 127.0.0.1');
    assert.ok(content.includes('php artisan migrate --force'), 'Entrypoint must execute database migrations');
    assert.ok(content.includes('PromotionalDrawSeeder'), 'Entrypoint must seed promotional draws when SEED_TEST_DATA=true');
    assert.ok(content.includes('queue:work'), 'Entrypoint must start Laravel background queue worker');
    assert.ok(content.includes('schedule:run'), 'Entrypoint must start Laravel 1-minute scheduler loop');
    assert.ok(content.includes('node server.js'), 'Entrypoint must start Next.js standalone server');
  });

  it('server-catalog.ts and next.config.ts safely resolve relative NEXT_PUBLIC_API_URL=/api/v1 against BACKEND_API_URL', () => {
    const serverCatalog = fs.readFileSync(path.join(projectRoot, 'frontend/src/lib/server-catalog.ts'), 'utf8');
    assert.ok(
      serverCatalog.includes('process.env.BACKEND_API_URL'),
      'server-catalog.ts must resolve relative NEXT_PUBLIC_API_URL against BACKEND_API_URL during SSR'
    );

    const nextConfig = fs.readFileSync(path.join(projectRoot, 'frontend/next.config.ts'), 'utf8');
    assert.ok(
      nextConfig.includes("!rawPublicUrl.startsWith('/')"),
      'next.config.ts rewrites must fall back to BACKEND_API_URL when NEXT_PUBLIC_API_URL is a relative path (/api/v1)'
    );
  });

  it('Preserves Hostinger MVP deployment files alongside Render/Railway single-hoster test configs', () => {
    assert.ok(fs.existsSync(path.join(projectRoot, 'render.yaml')), 'render.yaml must exist for Render free single-hoster deployment');
    assert.ok(fs.existsSync(path.join(projectRoot, 'railway.json')), 'railway.json must exist for Railway single-hoster deployment');
    assert.ok(fs.existsSync(path.join(projectRoot, 'docker-compose.yml')), 'docker-compose.yml must exist');
    assert.ok(fs.existsSync(path.join(projectRoot, 'SINGLE_HOSTER_DEPLOYMENT.md')), 'SINGLE_HOSTER_DEPLOYMENT.md must exist');
    assert.ok(fs.existsSync(path.join(projectRoot, 'HOSTINGER_DEPLOYMENT.md')), 'HOSTINGER_DEPLOYMENT.md must remain preserved for MVP');
    assert.ok(fs.existsSync(path.join(projectRoot, 'deploy/hostinger/deploy-hostinger.sh')), 'Hostinger deploy script must remain preserved');

    const entitlementMigration = fs.readFileSync(
      path.join(projectRoot, 'backend/database/migrations/2026_10_01_000001_create_course_entitlements_table.php'),
      'utf8'
    );
    assert.ok(
      !entitlementMigration.includes('virtualAs') &&
        !entitlementMigration.includes('storedAs') &&
        entitlementMigration.includes('trg_course_entitlements_bi'),
      'course_entitlements migration must avoid MariaDB 10.11 generated-column CHAR(36) Error 1901 by using standard VARCHAR columns + triggers'
    );
  });
});
