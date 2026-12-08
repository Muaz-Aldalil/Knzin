"""Build the KNZiN Hostinger-ready deployment ZIP (v4 layout).

What ships
----------
* frontend/ + backend/ + deploy/ source (tracked files only)
* backend/vendor/           production Composer dependencies (no dev packages)
* backend/database/schema/  importable schema snapshot for no-SSH hPanel deploys
* deploy/hostinger/         existing nginx + supervisor + deploy script
* root allowlist            deployment docs/configs + generated quickstart

Why
---
The previous archive was source-only: the host needed Composer, npm, and a
database migration run. This archive removes the Composer requirement and adds
a phpMyAdmin-importable schema, so a Hostinger VPS needs only PHP 8.4.1+,
MySQL/MariaDB, Node 20.9+ and nginx/PM2/Supervisor. The frontend is still built
on the host: a Windows-built Next bundle would ship Windows-only sharp binaries.

Safety
------
Tracked-tree-clean gate, strict archive allowlist, required-content gates,
forbidden-path gates, secret scan, schema import verification, CRC check, and
atomic publish.
"""

import fnmatch
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tempfile
import uuid
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_FINAL = ROOT.parent / "project_deploy.zip"
OUT_TMP = OUT_FINAL.with_suffix(".zip.tmp")

APP_ROOTS = ("frontend", "backend", "deploy")

# Tracked root files, plus the generated quickstart.
ROOT_KEEP = {
    "README.md",
    "MASTER.md",
    "DESIGN.md",
    "PROGRESS.md",
    "AGENTS.md",
    "HOSTINGER_DEPLOYMENT.md",
    "SINGLE_HOSTER_DEPLOYMENT.md",
    "Dockerfile",
    "docker-compose.yml",
    ".dockerignore",
    "railway.json",
    "render.yaml",
    "HOSTINGER-QUICKSTART.md",
}
GENERATED_ROOT_FILES = {"HOSTINGER-QUICKSTART.md"}

EXCLUDED_PREFIXES = (
    "frontend/src/tests/",
    "backend/tests/",
)
EXCLUDED_NAMES = {
    "frontend/AGENTS.md",
    "frontend/CLAUDE.md",
    "backend/phpunit.xml",
    "backend/.phpunit.result.cache",
}
EXCLUDED_FILE_PATTERNS = (
    "*.log", "*.key", "*.pem", "*.zip", "*.exe", "*.pyc",
    ".DS_Store", "Thumbs.db", "*.tsbuildinfo",
)
GITIGNORE_KEEP_PREFIXES = ("backend/storage/", "backend/bootstrap/")
GENERIC_EXCLUDED_DIRS = {"node_modules", "vendor", ".next", ".git", "__pycache__"}

SCHEMA_ARCNAME = "backend/database/schema/knzin-schema.sql"
QUICKSTART_ARCNAME = "HOSTINGER-QUICKSTART.md"


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def tracked_files() -> list[str]:
    return [p for p in git("ls-files", "-z").decode("utf-8").split("\0") if p]


def dirty_app_paths() -> list[str]:
    raw = git("status", "--porcelain", "--untracked-files=all", "--", *APP_ROOTS)
    return [line for line in raw.decode("utf-8", errors="replace").splitlines() if line.strip()]


def is_env_file(name: str) -> bool:
    return name == ".env" or (name.startswith(".env.") and name != ".env.example")


def excluded(rel: str) -> bool:
    name = rel.rsplit("/", 1)[-1]
    if rel.startswith(EXCLUDED_PREFIXES) or rel in EXCLUDED_NAMES:
        return True
    if is_env_file(name):
        return True
    if any(fnmatch.fnmatch(name, pat) for pat in EXCLUDED_FILE_PATTERNS):
        return True
    if name == ".gitignore" and not rel.startswith(GITIGNORE_KEEP_PREFIXES):
        return True
    if any(part in GENERIC_EXCLUDED_DIRS for part in rel.split("/")[:-1]):
        return True
    return False


def select_files() -> list[str]:
    selected = []
    for rel in tracked_files():
        top = rel.split("/", 1)[0]
        if rel not in ROOT_KEEP and top not in APP_ROOTS:
            continue
        if excluded(rel):
            continue
        selected.append(rel)
    return sorted(selected)


def head_bytes(rel: str) -> bytes:
    return git("show", f"HEAD:{rel}")


def build_vendor(tmp_root: Path) -> Path:
    """Install production-only Composer dependencies in a throwaway directory."""
    vendor_root = tmp_root / "composer"
    vendor_root.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / "backend/composer.json", vendor_root / "composer.json")
    shutil.copy2(ROOT / "backend/composer.lock", vendor_root / "composer.lock")
    composer = shutil.which("composer")
    if not composer:
        raise RuntimeError("Composer is not on PATH")
    install_args = [
        "install", "--no-dev", "--prefer-dist",
        "--optimize-autoloader", "--no-interaction", "--no-scripts", "--no-progress",
    ]
    # Python cannot CreateProcess a .bat directly; route Windows shims through cmd.
    command = ["cmd", "/c", composer, *install_args] if composer.lower().endswith((".bat", ".cmd")) else [composer, *install_args]
    subprocess.run(command, cwd=vendor_root, check=True)
    vendor = vendor_root / "vendor"
    if not (vendor / "autoload.php").is_file():
        raise RuntimeError("Composer finished without vendor/autoload.php")
    if (vendor / "phpunit").exists() or (vendor / "laravel" / "pint").exists():
        raise RuntimeError("Composer installed development packages into the production vendor")
    check = (vendor / "composer" / "platform_check.php").read_text(encoding="utf-8", errors="replace")
    if "PHP_VERSION_ID >= 80401" not in check:
        raise RuntimeError(f"Unexpected PHP platform floor in vendor/composer/platform_check.php: {check[:200]}")
    return vendor


def mysql_bin(name: str) -> str:
    override = os.environ.get("KNZIN_MYSQL_BIN")
    candidates = []
    if override:
        candidates.append(Path(override) / f"{name}.exe")
        candidates.append(Path(override) / name)
    candidates += [
        Path(r"C:\xampp\mysql\bin") / f"{name}.exe",
        Path(r"C:\xampp\mysql\bin") / name,
    ]
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    found = shutil.which(name)
    if found:
        return found
    raise RuntimeError(f"Could not find the {name} client (set KNZIN_MYSQL_BIN)")


def run_mysql(sql: str, database: str | None = None) -> str:
    cmd = [mysql_bin("mysql"), "-h", "127.0.0.1", "-P", "3307", "-u", "root", "-N", "-B"]
    if database:
        cmd.append(database)
    result = subprocess.run(cmd + ["-e", sql], capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"mysql failed: {result.stderr.strip()[-800:]}")
    return result.stdout.strip()


def dump_schema(tmp_root: Path) -> tuple[bytes, dict[str, int]]:
    """Create and verify a schema-only MySQL snapshot from Laravel migrations."""
    suffix = uuid.uuid4().hex[:8]
    build_db = f"knzin_schema_build_{suffix}"
    verify_db = f"knzin_schema_verify_{suffix}"
    try:
        run_mysql(
            f"DROP DATABASE IF EXISTS {build_db}; "
            f"CREATE DATABASE {build_db} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        )
        env = os.environ.copy()
        env.update({
            "DB_CONNECTION": "mysql",
            "DB_HOST": "127.0.0.1",
            "DB_PORT": "3307",
            "DB_DATABASE": build_db,
            "DB_USERNAME": "root",
            "DB_PASSWORD": "",
        })
        migrate = subprocess.run(
            ["php", "artisan", "migrate", "--force", "--no-interaction"],
            cwd=ROOT / "backend",
            env=env,
            capture_output=True,
            text=True,
        )
        if migrate.returncode != 0:
            raise RuntimeError(f"Schema migration failed: {migrate.stderr.strip()[-1200:]}")

        migration_files = len(list((ROOT / "backend/database/migrations").glob("*.php")))
        migration_rows = run_mysql("SELECT COUNT(*) FROM migrations;", build_db)
        if int(migration_rows) != migration_files:
            raise RuntimeError(f"Migration count mismatch: DB {migration_rows}, files {migration_files}")

        schema = subprocess.run(
            [
                mysql_bin("mysqldump"), "-h", "127.0.0.1", "-P", "3307", "-u", "root",
                "--no-data", "--skip-comments", "--single-transaction", build_db,
            ],
            capture_output=True,
            check=True,
        ).stdout
        migration_data = subprocess.run(
            [
                mysql_bin("mysqldump"), "-h", "127.0.0.1", "-P", "3307", "-u", "root",
                "--no-create-info", "--skip-comments", "--complete-insert", build_db, "migrations",
            ],
            capture_output=True,
            check=True,
        ).stdout
        # MariaDB writes empty DEFINER clauses that break imports on other hosts.
        schema = re.sub(rb"DEFINER=`[^`]*`(?:@`[^`]*`)?", b"", schema)
        body = (
            b"-- KNZiN schema snapshot (generated from Laravel migrations)\n"
            b"-- Import into an empty utf8mb4 database (phpMyAdmin or mysql CLI).\n"
            b"-- For upgrades use: php artisan migrate --force\n"
            b"SET FOREIGN_KEY_CHECKS=0;\n"
            + schema
            + b"\n"
            + migration_data
            + b"\nSET FOREIGN_KEY_CHECKS=1;\n"
        )
        if b"DEFINER=" in body:
            raise RuntimeError("Schema dump still contains DEFINER clauses")

        run_mysql(
            f"DROP DATABASE IF EXISTS {verify_db}; "
            f"CREATE DATABASE {verify_db} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        )
        sql_path = tmp_root / "schema.sql"
        sql_path.write_bytes(body)
        with sql_path.open("rb") as fh:
            imported = subprocess.run(
                [mysql_bin("mysql"), "-h", "127.0.0.1", "-P", "3307", "-u", "root", verify_db],
                stdin=fh,
                capture_output=True,
                text=True,
            )
        if imported.returncode != 0:
            raise RuntimeError(f"Schema import verification failed: {imported.stderr.strip()[-1200:]}")
        if int(run_mysql("SELECT COUNT(*) FROM migrations;", verify_db)) != migration_files:
            raise RuntimeError("Imported schema does not carry the full migrations ledger")
        trigger_count = int(run_mysql("SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema=DATABASE();", verify_db))
        if trigger_count < 1:
            raise RuntimeError("Imported schema lost its triggers")
        table_count = int(run_mysql("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE();", verify_db))
        if int(run_mysql("SELECT COUNT(*) FROM users;", verify_db)) != 0:
            raise RuntimeError("Schema snapshot contains user rows")
        if int(run_mysql("SELECT COUNT(*) FROM courses;", verify_db)) != 0:
            raise RuntimeError("Schema snapshot contains course rows")
        return body, {
            "migrations": migration_files,
            "tables": table_count,
            "triggers": trigger_count,
        }
    finally:
        for db in (build_db, verify_db):
            try:
                run_mysql(f"DROP DATABASE IF EXISTS {db};")
            except Exception:
                pass


def patch_env_example(data: bytes) -> bytes:
    if b"KNZIN_ADMIN_BOOTSTRAP_TOKEN=" in data:
        return data
    block = (
        b"\n# --- First Admin Bootstrap (production) ---\n"
        b"# Generate: openssl rand -hex 32\n"
        b"# Run: php artisan knzin:bootstrap-admin <email> --token=<value>\n"
        b"KNZIN_ADMIN_BOOTSTRAP_TOKEN=\n"
    )
    return data.rstrip() + b"\n" + block


def patch_deploy_script(data: bytes) -> bytes:
    old = b"composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction"
    new = (
        b'if [ -f vendor/autoload.php ]; then\n'
        b'  echo "==> Bundled vendor/ detected - skipping Composer install."\n'
        b'else\n'
        b'  composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction\n'
        b'fi'
    )
    if old not in data:
        raise RuntimeError("Could not find the Composer line in deploy-hostinger.sh")
    return data.replace(old, new, 1)


def patch_hostinger_doc(data: bytes) -> bytes:
    old = b"**PHP 8.2, 8.3, or 8.4**"
    new = b"**PHP 8.4.1 or newer** (8.2 and 8.3 will fail this dependency lock)"
    return data.replace(old, new, 1)


def quickstart() -> bytes:
    text = """# KNZiN — Hostinger quickstart

This archive is ready for a **Hostinger VPS** and conditionally ready for an
hPanel Cloud/Business plan. It is not a static site: the frontend is a Node
server and the backend is Laravel.

## What is already prepared

- `backend/vendor/` — production Composer dependencies. **Do not run Composer.**
- `backend/database/schema/knzin-schema.sql` — schema + migrations ledger for
  phpMyAdmin import when SSH is unavailable.
- `deploy/hostinger/` — nginx, Supervisor and deployment script.
- `backend/.env.example` and `frontend/.env.example` — templates (no secrets).
- Quickstart (this file).

## Not included on purpose

- `.env` files, Stripe/Google/SMTP credentials.
- Database rows, demo admin, courses, draws or uploaded media.
- `frontend/node_modules/` and `.next/` — a Windows-built bundle would carry
  Windows-only `sharp` binaries. Build on the Linux host.

## Hard requirement

**PHP 8.4.1 or newer** (the locked Symfony 8.1 packages require it), MySQL 8 /
MariaDB 10.4+, Node.js 20.9+, npm, nginx + PHP-FPM, and a process manager
(PM2/Supervisor) or an hPanel Node.js app.

---

## Path A — Hostinger VPS (recommended)

1. Unzip to `/var/www/knzin` (never into `public_html`):

   ```bash
   sudo mkdir -p /var/www/knzin && sudo chown -R $USER:$USER /var/www/knzin
   unzip project_deploy.zip -d /var/www/knzin
   cd /var/www/knzin
   ```

2. Install the stack exactly as in `HOSTINGER_DEPLOYMENT.md` §2 Step 1
   (nginx, PHP 8.4 + extensions, MySQL, Node 20, PM2, Supervisor). Composer is
   not needed.

3. Create the database and user in MySQL.

4. Configure Laravel:

   ```bash
   cd backend
   cp .env.example .env
   php artisan key:generate --force
   # edit .env: APP_URL, FRONTEND_URL, CORS_ALLOWED_ORIGINS, DB_*
   # generate and set a first-admin token:
   echo "KNZIN_ADMIN_BOOTSTRAP_TOKEN=$(openssl rand -hex 32)" >> .env
   cd ..
   ```

5. Configure and build the frontend:

   ```bash
   cd frontend
   cp .env.example .env.production
   # single-domain VPS: NEXT_PUBLIC_API_URL=/api/v1
   #                    BACKEND_API_URL=http://127.0.0.1:8000
   # api-subdomain:     https://api.yourdomain.com/api/v1
   npm ci
   npm run build
   cd ..
   ```

6. Deploy (migrations, storage link, caches, PM2):

   ```bash
   bash deploy/hostinger/deploy-hostinger.sh
   ```

7. Install nginx, SSL, Supervisor, cron and permissions per
   `HOSTINGER_DEPLOYMENT.md` §2 Step 4.

8. Register the first user in the UI, then bootstrap the administrator:

   ```bash
   php artisan knzin:bootstrap-admin you@example.com --token=<the token from .env>
   ```

---

## Path B — hPanel Cloud/Business (only if the plan supports it)

Required before starting: **PHP 8.4.1+**, SSH, Composer-free deployment (this
archive has vendor), Node.js Web App with Node 20.9+, and a 1-minute cron.
If any of those is missing, use Path A.

1. Create the MySQL database in hPanel.
2. Upload this archive outside `public_html`; put the **contents of `backend/`**
   in the API subdomain root (the included `.htaccess` forwards to `public/`).
3. Set PHP 8.4.1+ in hPanel.
4. Import `backend/database/schema/knzin-schema.sql` in phpMyAdmin into the
   empty database. (If SSH is available, `php artisan migrate --force` is the
   preferred path and is safe on an imported schema.)
5. Create `backend/.env` from `.env.example`, set the DB/domain values, run
   `php artisan key:generate --force`, `php artisan storage:link`, and the
   Laravel caches. Set `QUEUE_WORK_VIA_SCHEDULER=true`.
6. Add the 1-minute cron:
   `php /home/USER/domains/api.yourdomain.com/public_html/artisan schedule:run`
7. Upload the contents of `frontend/` to an hPanel Node.js app, set
   `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1` and
   `BACKEND_API_URL=https://api.yourdomain.com`, run `npm ci && npm run build`,
   and start with `npm run start`.
8. Register the first user, then run the bootstrap command through SSH/cron.

---

## Content and security

- The schema has **no courses, users, draws, tickets or admin accounts**.
  For a smoke test only, the demo catalog can be loaded with
  `php artisan db:seed --class=CourseCatalogSeeder --force`; it contains sample
  prices, promotional-ticket fields and external images, so review or replace it
  before production. Do not run the full `DatabaseSeeder` on production (it also
  adds reserve tickets and showcase draws).
- Uploaded media starts empty; upload course images/materials through the admin
  panel or copy them into `backend/storage/app/public`.
- Checkout needs real Stripe keys; `KNZIN_PAYMENT_SIMULATOR=false` in the
  template. Email needs real SMTP values.
- Set `APP_ENV=production` and `APP_DEBUG=false`.
- Update the Google OAuth redirect URI and Stripe webhook to the new domain.
- The ZIP was built on Windows: run shell scripts with `bash`, and invoke
  Laravel as `php artisan` (the executable bit is not preserved).

## Verify after deploy

- `https://yourdomain.com/up` returns healthy.
- `/ar` and `/en` load; catalog is empty until content exists.
- `/ar/admin/login` loads.
- Queue/scheduler run: see `storage/logs/worker.log` and the cron output.
"""
    return text.encode("utf-8")


def verify(archive_path: Path, schema_bytes: bytes) -> dict:
    with zipfile.ZipFile(archive_path) as zf:
        names = zf.namelist()
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"CRC corruption detected at: {bad}")
        name_set = set(names)

        violations = [
            n for n in names
            if n not in ROOT_KEEP and n.split("/", 1)[0] not in APP_ROOTS
        ]
        if violations:
            raise RuntimeError(f"Entries outside the allowlist: {sorted(violations)[:15]}")

        top_dirs = {n.split("/", 1)[0] for n in names if n not in ROOT_KEEP}
        if top_dirs != set(APP_ROOTS):
            raise RuntimeError(f"Unexpected top-level layout: {sorted(top_dirs)}")

        required = [
            "frontend/package.json",
            "frontend/package-lock.json",
            "frontend/next.config.ts",
            "frontend/.env.example",
            "frontend/ecosystem.config.cjs",
            "frontend/public/pdfjs/pdf.min.js",
            "frontend/public/pdfjs/pdf.worker.min.js",
            "backend/artisan",
            "backend/composer.json",
            "backend/composer.lock",
            "backend/.env.example",
            "backend/vendor/autoload.php",
            "backend/vendor/composer/installed.json",
            "backend/vendor/composer/platform_check.php",
            "backend/database/schema/knzin-schema.sql",
            "backend/storage/logs/.gitignore",
            "backend/storage/framework/cache/.gitignore",
            "deploy/hostinger/deploy-hostinger.sh",
            "deploy/hostinger/nginx-knzin.conf",
            "deploy/hostinger/supervisor-knzin-worker.conf",
            "deploy/single-hoster/entrypoint.sh",
            "deploy/single-hoster/nginx-unified.conf",
            QUICKSTART_ARCNAME,
        ] + sorted(ROOT_KEEP)
        missing = [r for r in required if r not in name_set]
        for prefix in ("backend/database/migrations/", "backend/database/seeders/"):
            if not any(n.startswith(prefix) for n in names):
                missing.append(prefix + "*")
        if not any(n.startswith("frontend/src/app/") for n in names):
            missing.append("frontend/src/app/*")
        if missing:
            raise RuntimeError(f"Missing required content: {missing}")

        forbidden_prefixes = [
            "frontend/src/tests/", "backend/tests/", "tests/", "tools/",
            "admin-demo/", "docs/", "specs/", "scripts/", ".github/",
            ".agents/", ".context/", ".opencode/", ".specify/", ".stitch/", ".vscode/",
            "backend/vendor/phpunit/", "backend/vendor/laravel/pint/",
            "backend/vendor/laravel/sail/", "backend/vendor/bin/phpunit",
        ]
        leaked = [p for p in forbidden_prefixes if any(n.startswith(p) for n in names)]
        if leaked:
            raise RuntimeError(f"Forbidden paths leaked into archive: {leaked}")

        media = [
            n for n in names
            if n.startswith("backend/storage/app/public/") and not n.endswith("/.gitignore")
        ]
        if media:
            raise RuntimeError(f"Untracked storage media leaked into archive: {media[:10]}")

        secrets = [
            n for n in names
            if is_env_file(n.rsplit("/", 1)[-1])
            or any(fnmatch.fnmatch(n.rsplit("/", 1)[-1], pat) for pat in ("*.key", "*.pem", "*.log"))
        ]
        if secrets:
            raise RuntimeError(f"Secret/log files leaked into archive: {secrets[:10]}")

        env_example = zf.read("backend/.env.example").decode("utf-8", errors="replace")
        if "KNZIN_ADMIN_BOOTSTRAP_TOKEN=" not in env_example:
            raise RuntimeError("Staged backend/.env.example lacks the admin bootstrap token")
        deploy_script = zf.read("deploy/hostinger/deploy-hostinger.sh").decode("utf-8", errors="replace")
        if "Bundled vendor/ detected" not in deploy_script:
            raise RuntimeError("Staged deploy-hostinger.sh was not patched for bundled vendor")
        if "PHP 8.4.1" not in zf.read("HOSTINGER_DEPLOYMENT.md").decode("utf-8", errors="replace"):
            raise RuntimeError("Staged HOSTINGER_DEPLOYMENT.md still advertises PHP 8.2/8.3")
        platform_check = zf.read("backend/vendor/composer/platform_check.php").decode("utf-8", errors="replace")
        if "80401" not in platform_check:
            raise RuntimeError("Bundled vendor does not target the PHP 8.4.1 floor")

        schema = zf.read(SCHEMA_ARCNAME)
        if schema != schema_bytes:
            raise RuntimeError("Schema entry does not match the verified snapshot")
        if b"DEFINER=" in schema:
            raise RuntimeError("Schema snapshot contains DEFINER clauses")
        if b"CREATE TABLE `users`" not in schema or b"INSERT INTO `migrations`" not in schema:
            raise RuntimeError("Schema snapshot is missing core tables or the migrations ledger")
        if b"TRIGGER trg_course_entitlements_bi" not in schema:
            raise RuntimeError("Schema snapshot is missing the course entitlement trigger")

        return {
            "files": len(names),
            "top_level": sorted(top_dirs) + sorted(n for n in names if n in ROOT_KEEP),
            "vendor_files": sum(1 for n in names if n.startswith("backend/vendor/")),
            "schema_bytes": len(schema),
        }


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    dirty = dirty_app_paths()
    if dirty:
        print("FAILED: application roots contain uncommitted/untracked changes:")
        for line in dirty[:15]:
            print("  " + line)
        print("Commit or remove them so the archive cannot silently omit new code.")
        return 1

    tmp_root = Path(tempfile.mkdtemp(prefix="knzin_deploy_build_"))
    vendor_dir = None
    try:
        files = select_files()
        if not files:
            print("FAILED: no tracked files selected.")
            return 1

        print("==> Building production Composer vendor...", flush=True)
        vendor_dir = build_vendor(tmp_root)
        vendor_size = sum(p.stat().st_size for p in vendor_dir.rglob("*") if p.is_file())

        print("==> Generating and verifying schema snapshot...", flush=True)
        schema_bytes, schema_stats = dump_schema(tmp_root)

        if OUT_TMP.exists():
            OUT_TMP.unlink()

        quickstart_bytes = quickstart()
        total_uncompressed = 0
        with zipfile.ZipFile(OUT_TMP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for rel in files:
                if rel == "backend/.env.example":
                    data = patch_env_example((ROOT / rel).read_bytes())
                    zf.writestr(rel, data)
                    total_uncompressed += len(data)
                elif rel == "deploy/hostinger/deploy-hostinger.sh":
                    data = patch_deploy_script((ROOT / rel).read_bytes())
                    zf.writestr(rel, data)
                    total_uncompressed += len(data)
                elif rel == "HOSTINGER_DEPLOYMENT.md":
                    data = patch_hostinger_doc(head_bytes(rel))
                    zf.writestr(rel, data)
                    total_uncompressed += len(data)
                elif rel in ROOT_KEEP:
                    data = head_bytes(rel)
                    zf.writestr(rel, data)
                    total_uncompressed += len(data)
                else:
                    full = ROOT / rel
                    if not full.is_file():
                        raise RuntimeError(f"Tracked file missing on disk: {rel}")
                    zf.write(full, arcname=rel)
                    total_uncompressed += full.stat().st_size

            zf.writestr(SCHEMA_ARCNAME, schema_bytes)
            total_uncompressed += len(schema_bytes)
            zf.writestr(QUICKSTART_ARCNAME, quickstart_bytes)
            total_uncompressed += len(quickstart_bytes)

            for path in sorted(vendor_dir.rglob("*")):
                if path.is_file():
                    arcname = "backend/vendor/" + path.relative_to(vendor_dir).as_posix()
                    zf.write(path, arcname=arcname)
                    total_uncompressed += path.stat().st_size

        stats = verify(OUT_TMP, schema_bytes)
        os.replace(OUT_TMP, OUT_FINAL)
    except subprocess.CalledProcessError as exc:
        print(f"FAILED: command exited {exc.returncode}: {exc.cmd}")
        return 1
    except Exception as exc:
        if OUT_TMP.exists():
            OUT_TMP.unlink()
        print(f"FAILED: {exc}")
        return 1
    finally:
        shutil.rmtree(tmp_root, ignore_errors=True)

    zip_size = OUT_FINAL.stat().st_size
    mb = lambda b: b / (1024 * 1024)
    print("=== KNZiN Hostinger-ready deployment ZIP (v4) ===")
    print(f"Files archived:        {stats['files']}")
    print(f"Composer vendor files: {stats['vendor_files']} ({mb(vendor_size):.2f} MB installed)")
    print(f"Schema snapshot:       {stats['schema_bytes'] / 1024:.1f} KB")
    print(f"Uncompressed:          {mb(total_uncompressed):.2f} MB")
    print(f"Final ZIP size:        {mb(zip_size):.2f} MB")
    print(f"Compression ratio:     {zip_size / total_uncompressed * 100:.1f}%")
    print(f"SHA-256:               {sha256(OUT_FINAL)}")
    print("Integrity:             OK - testzip() clean")
    print("Allowlist:             OK - frontend/ + backend/ + deploy/ + approved root files only")
    print("Required content:      OK - vendor, schema, manifests, migrations/seeders, deploy configs")
    print("Forbidden paths:       OK - agent/docs/tests/tools/specs/scripts/.github absent")
    print("Secrets:               OK - no active .env / keys / logs")
    print("Storage media:         OK - untracked test uploads excluded")
    print("Vendor platform:       OK - production-only, PHP >= 8.4.1")
    print(
        f"Schema import:         OK - {schema_stats['migrations']} migrations, "
        f"{schema_stats['tables']} tables, {schema_stats['triggers']} triggers, 0 demo rows"
    )
    print("PHP floor:             8.4.1 (symfony/console 8.1.9) - 8.2/8.3 will fail")
    print("Note:                  frontend builds on the host; Windows-built Next is not portable")
    print(f"Quickstart in ZIP:     {QUICKSTART_ARCNAME}")
    print(f"Output:                {OUT_FINAL}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
