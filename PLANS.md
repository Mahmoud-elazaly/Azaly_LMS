# Implementation progress

## Phase 0 — Complete

Reviewed the complete Hybrid Architecture blueprint and inventoried the workspace. The architecture and original bilingual Prometheus and Grafana HTML retain their original paths and SHA-256 hashes. The optional master prompt and separate execution roadmap were absent. The empty .git directory provides no usable Git metadata. ARCHITECTURE.md records the blueprint’s route and lab phase terminology decisions. The remaining Phase 0 documents define the data model, trust boundaries, deployment assumptions and gates.

Verified relevant compatibility guidance in the official Next.js, React, Tailwind CSS, Drizzle, Vitest, Playwright and pnpm sources. Chose Node.js 24 for deployment and CI with Node.js 22.13+ also supported by the manifest. Exact direct versions are in package.json.

## Phase 1 — COMPLETED

- Public portal includes Arabic and English home, about, catalog and course details. The localized shell establishes document direction, LTR code blocks, accessible navigation and cookie-backed theme preferences.
- Drizzle models courses, revisions and translations. The initial SQL and migration metadata are versioned in the workspace. Catalog reads exclude drafts, future publications and missing translations.
- Docker Compose defines persistent PostgreSQL, a schema migration job and a non-root web service with read-only catalog credentials. The development override binds PostgreSQL to loopback. Health and readiness have separate endpoints.
- ESLint, TypeScript, Vitest, Playwright and GitHub Actions configurations are present. CI requires a frozen lockfile install.

| Check | Actual result |
| --- | --- |
| git status --short --branch | Failed. The supplied .git directory has no usable metadata. No commit was created. |
| Node and pnpm discovery | Found Node 22.14.0 outside PATH and ran pnpm 11.9.0 through cached Corepack. |
| pnpm install --lockfile-only | Failed. Registry resolution returned EAI_AGAIN. Offline retry failed because the cache lacks @playwright/test metadata. No transitive lockfile was generated. |
| pnpm lint, typecheck, test, build, db:generate, db:migrate, test:e2e | Each was attempted. pnpm failed in dependency bootstrap before executing the underlying command. |
| Native Node assertions | Passed for supported locale direction and invalid-theme fallback. This check used Node type stripping without project dependencies. |
| docker compose config --quiet | Passed for the base configuration and combined development override with temporary placeholder values. |
| docker compose up --build -d --wait | Failed before build. The Docker daemon denied access to its local socket. |
| JSON configuration and migration metadata | Parsed successfully. Drizzle validation still requires dependencies. |
| Original asset hashes | Passed. Both SHA-256 hashes match the pre-edit inventory. |

At the initial implementation checkpoint, application rendering, database migration and connectivity, readiness, smoke tests, CI, and startup were still unverified. The WSL acceptance results below supersede this checkpoint. With a working registry and Docker environment, generate and commit the lockfile, use a fresh dedicated database, verify the initial migration snapshot, and run the Phase 1 acceptance suite before opening Phase 2.

### Phase 1 verification retry

The registry still fails DNS resolution and pnpm still cannot generate the lockfile. Docker daemon access remains denied, and Git metadata is still unavailable. CI now checks for HTTP 503 before applying the catalog migration and applies the migration twice to exercise repeatability. The Compose configuration checks passed again. The workflow YAML parsed and the readiness script passed Bash syntax validation. The new CI checks still require a runtime verification run.

### Phase 1 self-hosted acceptance coverage

CI now starts a disposable Compose project, checks readiness using the web service's catalog reader, tests that the reader can select course metadata and lacks course write privileges, then recreates PostgreSQL with the same named volume and checks that a test row survives. CI tears down only its disposable project and volume.

Validated the updated workflow with Python YAML parsing and `bash -n` on every shell step. Base and development `docker compose config --quiet` passed. A fresh `pnpm install --lockfile-only` attempt failed fetching registry metadata. DNS checks for npm, Yarn and GitHub failed, and `docker info` still returned permission denied. The new Compose runtime checks remain unexecuted. The Phase 1 gate remains open.

### WSL host access and Phase 1 acceptance retry

**Phase 1 remains BLOCKED.** The WSL host may have the necessary access, but this Codex execution sandbox could not use it. The exec tool rejected the request for elevated registry, Docker and Git access because sandbox escalation is disabled by the managed approval policy.

| Check | Actual result |
| --- | --- |
| Git repository and worktree discovery | Git recognized no worktree. The workspace exposed an empty read-only .git directory. No parent Git directory or local history bundle was found during inspection. |
| `git init -b main` | Failed on the read-only .git mount. No project repository or commit was created. |
| Git ignore patterns | Passed using temporary Git metadata outside the project. Local env files, dependencies, generated artifacts and local tool settings are ignored. The example env remains trackable. |
| Node, npm, Corepack, pnpm | Executed Node 22.14.0, npm 10.9.2, Corepack 0.31.0 and pnpm 11.9.0. |
| Registry and lockfile | curl failed DNS resolution. Lockfile-only install failed fetching package metadata. Frozen install reported the missing lockfile. |
| Lint, typecheck, Vitest, production build, Drizzle generation and migration, Playwright | Attempted all commands. Dependency bootstrap failed before the underlying commands ran. |
| Compose and CI static checks | Both Compose configurations passed. Workflow YAML parsed and each shell step passed Bash syntax validation. |
| Docker build and startup | `docker compose up --build -d --wait` stopped at Docker socket permission denial. PostgreSQL, its permissions and persistence, logs and service restart remain unverified. |
| Local HTTP routes | Requests to /ar, /en, /api/health and /api/ready could not connect to port 3000. |
| Local environment and references | Created a mode-0600 local .env with distinct generated passwords. Cleared prefilled values from .env.example. Verified local generated passwords were absent from the checked command logs and tracked configuration. Both reference hashes still match. |

CI's Compose teardown now preserves the named volume. GitHub-hosted CI was unavailable to execute. README records startup and non-destructive stop commands. Phase 2 has not started.

### Docker-first development and verification

Node.js 24 and Corepack live in the build images. Corepack reads the pinned pnpm version from package.json. All dependency installation, lint, type checking, Vitest, the production build, migration commands, and Chromium smoke tests have Docker workflows. Production keeps its frozen install and standalone runtime. The development service bind-mounts source, and the test profile runs Playwright with a dedicated Compose project and database. PostgreSQL has no host port in either configuration. Credentials remain runtime configuration.

Passed `docker compose config --quiet` with the base file and with the development overlay and test profile enabled. Validated CI YAML and Bash syntax and checked the resolved Compose targets, network, mounts, and volume. Per the Docker access restriction, did not call the daemon from the sandbox. The README provides the temporary-container command to generate the lockfile and the host-side verification commands.

**Phase 1 remains BLOCKED.** Lockfile creation and commit, frozen installation, image builds, quality checks, startup, migrations, route and endpoint verification, and persistence testing await execution on the WSL host. Phase 2 has not started.

### Docker dependency build approval

The WSL host generated `pnpm-lock.yaml`. Its first Docker development build failed at `pnpm install --frozen-lockfile` with `ERR_PNPM_IGNORED_BUILDS` for `@swc/core@1.16.22`. The locked transitive dependency comes from `next-intl`. pnpm 11's strict build policy requires an explicit decision for its native-binding postinstall.

Added only `'@swc/core@1.16.22': true` to the workspace `allowBuilds` map. Preserved the existing approval entries, strict build policy, Node.js 24, pnpm 11.9.0 and frozen install. pnpm 11.9.0's lockfile settings check does not include `allowBuilds`, and the dependency graph is unchanged, so the generated lockfile was preserved.

Static checks passed for the YAML approval, locked version, package manifest specifiers, frozen-install instruction and development Compose configuration. The sandbox's lockfile-only frozen check encountered registry DNS errors during supply-chain verification. The Docker build remains to be verified on the WSL host with `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml build dev`.

### Dockerized quality check fixes

The WSL host confirmed the development image built with pnpm 11.9.0 and the frozen lockfile. Vitest passed all three tests. ESLint failed on the anonymous PostCSS default export. Both `next typegen` and the production build's TypeScript validation failed with `EACCES` on `/app/tsconfig.json`.

Next.js 16.4.5 writes suggested TypeScript options when absent. The project's missing `allowJs` option triggered that write. The dev image owned the `/app` directory as `node`, but the source copy left the image's `tsconfig.json` owned by root. Compose mounts only `app`, `src`, and `tests`, so WSL bind-mount permissions were not involved in this write.

Named the PostCSS config before exporting it, made `allowJs: false` explicit to preserve TypeScript-only checking, and copied dev image source and config files with ownership assigned to `node`. The runtime user stays non-root. Both generated route type paths and `next-env.d.ts` were already correct and are retained.

The PostCSS import, TypeScript config and Docker ownership assertions, and development Compose validation passed in the sandbox. The four Docker quality checks still need a WSL rerun against the rebuilt dev image. Phase 1 remains open.

### Database environment type check

The latest WSL Docker run passed the development image build, ESLint, and Next.js route type generation. TypeScript reported three TS2345 errors in `tests/unit/foundation.test.ts`, so Vitest and the production build did not run in that command chain.

`readDatabaseUrl()` previously accepted `NodeJS.ProcessEnv`. Next.js makes `NODE_ENV` required on that interface, although the function only reads `DATABASE_URL`. Narrowed the parameter to an optional `DATABASE_URL` and projected that field from `process.env` for no-argument callers. URL validation, redacted errors, and the existing test fixtures are unchanged.

Development Compose validation and static source checks passed. Lint, typecheck, Vitest, and the production build still need the Docker rerun on WSL. Phase 1 remains open. Phase 2 has not started.

### Final Phase 1 acceptance audit

The WSL host reported a successful Docker development build and frozen install, passing ESLint and TypeScript, passing Vitest (3/3), and a passing Next.js production build. PostgreSQL, Drizzle migrations and the running application were reported working. This session did not independently observe those runtime results.

Added a host-side acceptance runner at `infra/verify-phase1.sh`. It uses a uniquely named Compose project, a dedicated persistent volume, generated test credentials and no host port publication. It runs the existing smoke suite before writing a persistence marker, verifies Drizzle history and catalog privileges, checks liveness and failed readiness during a database outage, then recreates PostgreSQL and restarts the app to verify persistence and recovery. The smoke suite now checks both theme states and captures mobile navigation page errors.

Static checks passed for the runner's Bash syntax, resolved Compose isolation and volume, Git ignore rules, and absence of local database credential values from Git candidates. The existing web and migration images use the non-root Node user. The original architecture and course files retain their checksums. Git is initialized on `main` with no commits or configured remote. The session has no usable author identity.

**Phase 1 remains open.** The host-side script and enhanced Playwright tests have not run in this session. Review the WSL output and create the initial local commit before closing Phase 1. Phase 2 has not started.

### Phase 2 entry gate review

Phase 1 remains open. The latest WSL evidence in this repository still reports the successful frozen install, ESLint, TypeScript, Vitest (3/3), and Next.js production build. No final Playwright or isolated database acceptance output was present. The required bilingual browser checks, catalog database permissions, migration history, readiness during an outage, data persistence, and recovery still need recorded results.

The Phase 1 runner passed `bash -n`, and the base and development/test Compose configurations passed `config --quiet`. Requests to the local health and readiness endpoints could not connect from this session. A single `docker info --format '{{.ServerVersion}}'` check returned Docker socket permission denied. No escalation or daemon-dependent test was retried. Run `bash infra/verify-phase1.sh` on the WSL host and capture the output.

Git has staged Phase 1 files on `main` with no commits. The staged whitespace check flags three existing Markdown hard breaks in the original blueprint, which remains byte-for-byte preserved. Phase 2 has not started. No authentication dependencies, schema changes, or bootstrap commands were added.

### Phase 1 closure — WSL acceptance passed

Reviewed `/tmp/azaly-phase1-verification.log` for project `academy-verify-7cbdea396bb0`. The Docker build reused a successful frozen-install layer, lint and typecheck passed, Vitest passed 3/3, and production builds completed. Playwright passed 5/5, covering bilingual direction and language switching, mobile overflow and browser errors, both themes, readiness, empty and localized catalog results, and draft exclusion. Drizzle migrations succeeded on the isolated PostgreSQL database and on repeat application. Both locale routes and both probes returned HTTP 200. The web process ran as non-root. Catalog permissions passed. Stopping PostgreSQL kept liveness at 200 and changed readiness to 503. After database container recreation and web restart, readiness returned 200 and the marker row survived. The verification volume was retained. Phase 1 is complete. Git still has no initial commit.

## Phase 2 — COMPLETED

### Identity schema and permission boundary

Added the additive Drizzle migration `0001_identity`, its schema definitions and snapshot, and a rollback-only SQL permission test. The private identity schema defines users, accounts, sessions, verification records, the four roles, and privileged role-change audit records. The migration creates an authentication runtime group without login credentials. It permits identity and session operations while withholding role and account-status mutations and leaving administrative audit data outside the runtime group's grants. The catalog tables and existing catalog reader grants are preserved.

No Better Auth dependency, browser endpoints, database login, or Docker runtime wiring has been added in this slice. Verify the migration and the permission test on an isolated WSL database before wiring the adapter. Better Auth package compatibility, owner bootstrap, server-side RBAC and auditing policy, bilingual UI, and automated runtime acceptance remain pending. No live database or Docker volume was changed.

Static validation passed for migration order, snapshot linkage and catalog snapshot preservation, the new table names, and base Compose configuration. Phase 2 migration and SQL permission execution are still pending on WSL. See README.md for the isolated commands.

### Phase 2 Slice 1 — verified on WSL

The WSL host confirmed that `academy-identity-bfcbf405ed55` applied the Drizzle migrations twice successfully. The rollback-only identity permission test passed. Lint, type checking and Vitest passed in `academy-dev` with 3/3 tests.

### Phase 2 Slice 2 — Better Auth core and Owner bootstrap

Pinned Better Auth 1.7.27 and moved Drizzle ORM to 0.45.2 to satisfy the official adapter peer constraint. Added an additive migration guarding privileged registration fields and preventing removal, demotion, or banning of an active Owner. The catalog reader remains separate. The Docker CLI provisions an independent authentication login without rotating an existing password. Owner creation is transactionally serialized, hashes the password using Better Auth, and writes a role-change audit entry.

Exposed only email sign-up, email sign-in, sign-out, and a sanitized session summary. Sign-up uses the Student role, skips automatic sign-in, and returns the same success shape for duplicate email registration. Sessions are database-backed and HTTP-only, with secure cookies for HTTPS. Mutations enforce the configured origin and Better Auth checks. Added server-side checks for the four roles and constrained the Admin plugin custom roles. Admin endpoints, the bilingual UI, email delivery and the application user-management workflow are still pending.

Native Node RBAC assertions, source syntax, development and production Compose validation, and the isolated WSL runner and README Bash syntax passed. The lockfile still needs a WSL Docker refresh. The frozen build, quality checks, auth migration and permissions, bootstrap, HTTP smoke tests and Playwright have yet to run for Slice 2. No package installation or Docker runtime test was attempted inside the sandbox. No existing volume or reference course was modified.

### Phase 2 — full implementation ready for WSL verification

Slice 1 WSL evidence remains verified above. Completed bilingual login, registration, logout, profile and protected role dashboard routes. The Owner and Admin user-management view and API use the same server-side policy and PostgreSQL mutation function. The database rechecks the actor’s active session and target scope, serializes privileged mutations, revokes target sessions, and records role and suspension changes atomically. Public auth filters submitted fields and the localized login uses an allowlisted return path. Existing catalog schema and grants are unchanged.

Added Playwright coverage for both locales, failed login and logout, direct HTTP role denials, role and status revocation, expiry, and audit records. The isolated Phase 2 runner also verifies bootstrap, database permissions, the standalone production container, and session persistence across web restart. Email verification and recovery remain unavailable without mail delivery. Proxy client-IP and single-process rate-limit assumptions are documented in README.md.

At this checkpoint, Phase 2 was open for runtime verification. No packages were installed, no Docker runtime commands were executed in the sandbox, and no live volume was changed. The WSL lockfile refresh and acceptance commands are documented in README.md. Phase 3 has not started.

### Phase 2 registration smoke failure

Reviewed the WSL log. The refreshed frozen graph, builds, lint and typecheck, Vitest (7/7), repeatable migrations, database permissions, auth-login provisioning, and repeatable Owner bootstrap passed. The invalid-origin sign-up returned 403. The first valid-origin sign-up returned 503, stopping the run before later HTTP or browser checks.

The origin check runs after synchronous environment validation and pool construction. The retained log cannot distinguish an async Better Auth initialization error from a runtime handler or database error because the browser response was generic and the runner removed the container before printing logs. Added a TCP preflight under the actual authentication login, redacted Better Auth failure diagnostics, and capture of the last 50 web log lines before failed-run cleanup. No credentials or request payloads are logged by these diagnostics. Static Compose and shell validation and the diagnostic redaction assertion passed. The underlying registration failure remains unconfirmed until the isolated WSL rerun.

### Phase 2 registration request preparation fix

The WSL rerun verified TCP authentication and identity grants, then logged a TypeError in request preparation before Better Auth handled registration. Next.js 16.4.5 wraps dynamic route requests in a Proxy. Node 24.22.3's Undici Request constructor accesses private Request fields when passed the existing request object. The Proxy does not carry those fields, so the initial `new Request(request, { headers })` fails before payload parsing. The string-body construction does not require a duplex option.

The request builder now reads JSON through the incoming request's framework-supported accessor and constructs a fresh Request using its URL, copied headers, and the validated JSON string. Origin checks still run before preparation. A unit test uses a proxied streaming Request and checks field filtering, header preservation and malformed payload rejection. Syntax checks passed locally. The new Vitest test and isolated Phase 2 runtime rerun are pending on WSL.


### Phase 2 closure — 2026-11-22

**Phase 2 is COMPLETED and closed.** Reviewed the successful WSL Docker run of `bash infra/verify-phase2.sh` for isolated project `academy-auth-bc5e657777ab`, recorded in `/tmp/azaly-phase2-verification.log`.

| Check | Verified result |
| --- | --- |
| Frozen dependency installation and production images | Passed |
| ESLint and TypeScript | `eslint . --max-warnings=0` and `next typegen && tsc --noEmit` passed |
| Vitest | 3 files, 10/10 tests passed |
| Next.js production build | Passed |
| PostgreSQL and Drizzle | Migrations passed twice. Rollback-only permission checks and the `academy_auth` TCP login and grants preflight passed. |
| Auth login provisioning and Owner bootstrap | Provisioning passed. The first bootstrap created the Owner; the second preserved it. |
| HTTP authentication smoke | Registration, duplicate response, sign-in, roles, CSRF rejection, and logout passed. The Owner session survived an app restart and logout revoked it. |
| Playwright | 7/7 passed, including identity 2/2 and public portal 5/5. |

The successful runtime and browser checks supersede the earlier registration failure and pending verification entries. Phase 3 has not started.

## Phase 3 — COMPLETED

Added the bilingual browser course builder and protected authoring API. Instructors work on their own courses, Owners and Admins can work across courses, and guest and Student requests are denied. The builder supports independent Arabic and English metadata and content, ordering, draft preview, publication, republishing, withdrawal and archival. A separate database login executes only the scoped authoring command, which is owned by a non-superuser definer role with no login. Migration 0004 is additive and preserves the existing catalog reader and authentication grants. Complete publications create immutable snapshots and audit events. The public catalog only reads published metadata and omits withdrawn courses.

Added Vitest validation and role tests, rollback-only database permission checks, and a Playwright builder test for two unrelated courses created through the UI. The isolated WSL runner retains its own volume and publishes no ports. Bash syntax, source syntax for non-JSX TypeScript and JavaScript, Compose configuration, and migration metadata received local static checks. The initial static checks were followed by the WSL acceptance runs below.


### Phase 3 closure — 2026-11-23

**Phase 3 is COMPLETED and closed.** The first isolated WSL run, `academy-builder-a4a526d15f64`, surfaced lint findings. After those fixes, the isolated rerun `academy-builder-a5499c4fd4e3` passed `bash infra/verify-phase3.sh`. Evidence was reviewed in `/tmp/azaly-phase3-verification.log`.

| Check | Verified result |
| --- | --- |
| Quality and build | ESLint with zero warnings, Next.js route type generation, TypeScript, and the production build passed. |
| Vitest | 13/13 tests passed. |
| PostgreSQL | The additive authoring migration and migration replay passed. The rollback-only authoring permission checks passed. |
| Runtime | The isolated production web container passed the authentication smoke checks, including Owner session persistence across restart and revocation on logout. |
| Playwright regression | Identity and public portal suites passed 7/7. |
| Playwright course builder | 1/1 passed. It verified author scope and browser-only creation and bilingual publication of independent courses, draft isolation, republishing, withdrawal, and archival. |

The successful rerun supersedes the earlier lint failure and pending verification. Phase 4 has not started.

## Phase 4 — Completed

Implemented version-pinned enrollments, the bilingual learner player and My learning, lesson completion, bookmarks, resume across sessions, and the course-level quiz and grade history requested for this phase. Added optional localized multiple-choice questions to the course builder. Published revisions retain their own quiz definitions and private answer keys. New enrollments require a published structured snapshot. Existing enrollments continue using their pinned revision after a course is republished or withdrawn.

Migration 0005 adds learner records and a scoped database function owned by a restricted non-superuser role. The separate learner connection has no underlying table privileges. The function authenticates the Student and enforces enrollment ownership, grades selected answers against the pinned snapshot, and records immutable attempts. Catalog, identity and authoring runtime grants remain unchanged. No new npm dependencies were introduced.

Added Vitest policy checks, rollback-only PostgreSQL permission and grading tests, and a Playwright learner journey. The isolated Phase 4 runner also rehearses the prior browser suites. Local Bash, non-JSX source syntax, Compose configuration, and migration metadata checks were performed. The WSL runtime checks were pending at implementation time. The closure record follows.

### Application review and Phase 4 closure — 2026-11-23

Reviewed the implemented public, account, management, authoring and learner flows against the blueprint. Shared UI now lives in `app/_components`. Database queries, pool creation and command calls live in `src/db`. Services in `src/features` retain authorization and publication policy. The public query still selects the latest eligible published revision and its requested translation.

Fixed loss of the selected draft or enrollment across login and language changes. Guests can sign in from a course detail page and return there to enroll. Arabic and English account forms distinguish service outages from rejected submissions. The player constrains long code samples to their own scroll area on small screens. Publishing checks for started translations in lesson and quiz content as well as course metadata. CI now invokes the authenticated acceptance suites, and Playwright exercises the standalone server.

| Check | Observed result |
| --- | --- |
| `bash infra/verify-phase4.sh` | Final run exited 0 in isolated project `academy-learning-bcc7a9652c90`. Log at `/tmp/azaly-lms-review-final-20261123.log`. An earlier run identified an ambiguous alert selector. The final assertion checks the form itself. |
| Quality and build | Frozen dependency layer, zero-warning ESLint, route generation, TypeScript and production build passed. Vitest passed 16/16 across five files. |
| Database and HTTP | Migrations applied twice. Identity, authoring and learner SQL permission checks passed. Owner bootstrap was repeatable. Auth smoke verified origin enforcement, sign-in, session persistence across restart and revocation on logout. |
| Browser | Playwright passed 9/9 in Chromium. Seven public and identity tests, one course builder journey and one learner journey passed. The learner journey verified a 375px Arabic player with a long LTR code line, an Arabic/English round trip on the same enrollment and return to that enrollment after login. |
| Development stack | Read-only requests from the running `academy-dev` service returned HTTP 200 for `/api/health`, `/api/ready`, `/en/login`, `/ar/login` and `/api/auth/get-session`. Node pg connection and schema checks passed for the configured auth, authoring and learner roles. |
| Static and source checks | `git diff --check`, Bash syntax checks for the four phase runners and `docker compose -f compose.yaml -f infra/compose.dev.yaml --profile test config --quiet` passed. `git hash-object prometheus-grafana-course-bilingual.html` matched the tracked blob. |

The Phase 4 acceptance gate is complete. Authenticated write tests used the isolated database. Hosted CI execution, other browser engines, manual assistive-technology testing and production load testing were outside this run.

### Project review skills — 2026-11-23

Installed the code, test and documentation review skills under `.agents/skills` from `amElnagdy/guard-skills`. The installer arguments were `--repo amElnagdy/guard-skills --ref ffa26036b7b5e77b20b5d679304a703b6fd1a43d --dest .agents/skills --path skills/clean-code-guard skills/test-guard skills/docs-guard`.

For each installed directory, Codex's `quick_validate.py` passed and `diff -qr` against the pinned checkout found identical files (22 files in total). The upstream MIT notice was copied to `.agents/skills/guard-skills.LICENSE` and verified with `cmp`.

## Azaly LMS v0.2.0

Renamed the app to Azaly LMS in the localized shell, browser title, and About page. The navy and mint A mark in `app/icon.svg` serves as the header logo and browser icon. The localized footer reads version `0.2.0` from `package.json`. The wordmark and version number stay LTR in the Arabic interface. `AGENTS.md` documents the design skills, UI checks, version tagging, GitHub checks, and local stack rebuild.

- Vercel Web Design Guidelines installer arguments `--repo vercel-labs/agent-skills --ref 5a37a6329fbad3666c3207392a6a7c0110e92efb --dest .agents/skills --path skills/web-design-guidelines`.
- Anthropic Frontend Design installer arguments `--repo anthropics/skills --ref e4bb5d960d87126ff3b3a8af1a104b7db67560ba --dest .agents/skills --path skills/frontend-design`.
- UI/UX Pro Max pinned commit `6ec2bb58334ca3014573c4cbd4834ee3a40afd9d` from `nextlevelbuilder/ui-ux-pro-max-skill`. Ran its `generatePlatformFiles('/staging', 'codex')` renderer with Node.js 24 in an offline container and copied the generated `ui-ux-pro-max` directory into `.agents/skills`.

| Check | Observed result |
| --- | --- |
| Skill installation | `quick_validate.py` passed for all three. `cmp` verified both downloaded skill instructions and the generated Codex instructions. `diff -qr` matched the bundled UI/UX Pro Max data and scripts. The Vercel checklist matched its declared SHA-256. |
| UI/UX Pro Max | `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` returned the e-learning profile with partial RTL support. A separate `--stack nextjs` search returned framework guidance. |
| Development stack | `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` rebuilt and started the web service with the existing PostgreSQL volume. Once Next.js was listening, `/api/health` and `/api/ready` returned HTTP 200. The running container reported package version `0.2.0`. |
| Development browser | Chromium passed eight combinations of Arabic and English, widths of 375 and 1280 px, and light and dark themes. Each About page check verified the title, decoded logo, localized version and its LTR direction, visible keyboard focus, document direction, LTR code, and absence of horizontal overflow. |
| Isolated acceptance | `bash infra/verify-phase4.sh` exited 0 in `academy-learning-03e6b8bdb333`. Frozen install, lint, type checking, production build, 16 unit tests, migration replay, permission checks, and authentication smoke passed. Chromium passed 10 tests, including branding and release version in both locales. Log at `test-results/azaly-0.2.0-acceptance.ZSl6G0.log`. |
| Source preservation | `git diff --check` passed for project changes. The staged check flagged upstream whitespace in the pinned UI/UX Pro Max `scripts/design_system.py`, which was preserved verbatim. `git hash-object` matched `HEAD` for the original blueprint and course HTML. |

## Local sign-in repair

A sign-in submission reached the development server as GET before the client handler was ready. The form now declares POST explicitly and enables submission after hydration. The development server accepts loopback assets at `127.0.0.1` and omits account page queries from incoming request logs. The running app's authentication database returned an account count of zero.

| Check | Observed result |
| --- | --- |
| Local rebuild | `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` rebuilt the local service. `/api/health`, `/api/ready`, `/api/auth/get-session`, `/ar/login`, and `/en/login` returned HTTP 200 after startup. Both home pages displayed `0.2.0`. |
| Browser and logging | Chromium verified both sign-in and registration forms in Arabic and English at 375 and 1280 px in light and dark themes. The forms used POST, enabled submission after hydration, showed keyboard focus, and kept password inputs LTR. Both languages showed loading guidance and blocked submission with JavaScript disabled. A synthetic account query marker stayed out of the development log. |
| Isolated acceptance | `bash infra/verify-phase4.sh` exited 0 in `academy-learning-a1c51bd0fdf2`. Lint, type checking, production builds, 16 unit tests, migration replay, permissions, authentication smoke, and all 11 Chromium tests passed. Log at `test-results/azaly-auth-form-acceptance.dE7ZEu.log`. |

The first browser run exposed missing loading guidance in the JavaScript-disabled test. The corrected run passed after reclaiming Docker network slots from finished verification projects with `docker compose -p <test-project> -f compose.yaml -f infra/compose.dev.yaml --profile test down`. The verification data volumes were retained.

## Azaly LMS v0.3.0 — Closed registration and sign-in redesign

Reviewed the Hybrid Architecture MVP blueprint, the existing Better Auth and Drizzle setup, and `Azaly_LMS_SignIn_AdminOnly_Mockup.html`. The HTML stays at its original path as an offline reference. The release reuses the Azaly LMS icon, locale routes, secure sessions, theme cookie, and active Owner protection.

The centered sign-in, localized activation, and protected user directory share Navy and Mint tokens. The directory displays database counts and supports search, sorting, filtering, pagination, invitations, and audited edits. `OWNER` can manage `ADMIN`, `INSTRUCTOR`, and `STUDENT` accounts. `ADMIN` can manage instructors and learners. Role and status changes revoke the target's sessions. Registration returns HTTP 404 and the database denies direct runtime account inserts. Activation consumes a 48-hour token digest in the same transaction as account creation.

| Area | Added and updated files |
| --- | --- |
| Pages and shell | `app/[locale]/[account]/page.tsx`, `app/[locale]/activate/page.tsx`, `app/[locale]/admin/{page,users/page,reports/page}.tsx`, `app/[locale]/{layout.tsx,styles.css,account.css}`, `proxy.ts`, `next.config.ts` |
| UI | `app/_components/{account-icon,account-ui,admin-shell,auth-form,navigation,user-dialogs,user-directory}.tsx` |
| API and identity | `app/api/admin/users/route.ts`, `app/api/auth/{[...all],activate}/route.ts`, `src/features/identity/{auth,copy,directory,invitation-mail,management,request,return-path}.ts`. Removed unused `src/features/identity/actions.ts`. |
| Database | `src/db/{identity,identity-schema}.ts`, `src/db/migrations/0006_closed_registration.sql`, `src/db/migrations/meta/{0006_snapshot,_journal}.json` |
| Build and configuration | `.dockerignore`, `.env.example`, `compose.yaml`, `infra/compose.dev.yaml`, `package.json`, `playwright.config.ts` |
| Tests | `tests/e2e/{course-builder.spec,identity.spec,learning.spec,test-accounts}.ts`, `tests/integration/{auth-smoke.mjs,identity-permissions.sql,invitation-mail-capture.mjs}`, `tests/unit/auth-request.test.ts` |
| Documentation | `ARCHITECTURE.md`, `CODEX_HANDOFF.md`, `DATA_MODEL.md`, `PLANS.md`, `README.md`, `SECURITY_THREAT_MODEL.md` |

| Check | Observed result |
| --- | --- |
| UI design review | Ran `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` and `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'forms and accessibility' --stack nextjs`. Reviewed the mockup in Chromium and applied the bundled Web Design Guidelines to labels, live feedback, focus, dialog keyboard behavior, content direction, and mobile overflow. |
| Upgrade and schema | Applied migrations `0000`–`0005` to an isolated PostgreSQL 17 instance, seeded existing users, a credential and sessions, then applied `0006`. Existing credentials and sessions remained available. Verified restricted grants, Owner and Admin scope, session revocation, invitation single use, expiration, rotation and revocation, and the database rate limit. `pnpm db:generate` with the updated snapshot reported no schema changes. |
| Local stack | `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml run --rm --build migrate` applied the migration. Rebuilt with `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` on the existing `academy-dev_postgres-data` volume. `/api/health` and `/api/ready` returned HTTP 200. Both home pages displayed `0.3.0`. Both localized registration URLs returned 404. |
| Local Chromium | Sign-in passed Arabic and English at 320px and 1280px in light and dark themes. Verified centered card, LTR credentials, logo, visible keyboard focus, password reveal, dialog dismissal and focus return, and no horizontal overflow. Final 320px account header measured 136px in both locales and themes. |
| Contrast | Checked the account palette pairs. Light and dark supporting copy measured 5.48:1 and 7.91:1. The mint button text measured 12.35:1. Darkened the light input boundary to reach 3.25:1 against the field surface. The dark boundary measured 4.06:1. |
| Isolated acceptance first pass | `bash infra/verify-phase4.sh` passed lint, type checking, 16 unit tests, production builds, migration replay, database grants and HTTP auth smoke. Nine of 11 Chromium tests passed. Corrected the ambiguous no-JavaScript field locator and waited for the System theme update before reloading. Log at `test-results/azaly-0.3.0-acceptance.T4lhyR.log`. |
| Isolated acceptance retry | All 12 identity and public browser tests passed. The course-builder suite found the same password locator ambiguity in its existing sign-in helper. Updated the authoring and learner helpers to target the exact field label. Log at `test-results/azaly-0.3.0-acceptance.c73f7M.log`. |
| Isolated acceptance completed | `bash infra/verify-phase4.sh` exited 0 in `academy-learning-d1e4f71a989f`. Frozen dependency install, lint, type check, 16 unit tests, production builds, migration replay, three database permission checks, origin rejection and session restart smoke passed. Chromium passed 14 tests, including 12 identity and public tests and the authoring and learning suites. Sign-in and the admin directory passed both locales, 320px and 1280px, and System, Light and Dark themes. Log at `test-results/azaly-0.3.0-acceptance.g1pGbA.log`. |
| Final images | `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml build web` and `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` passed with the final contrast adjustment. Both probes returned HTTP 200 after the rebuild. Chromium confirmed the final field border, displayed version, document direction, and no overflow at 320px in both locales and themes. Log at `test-results/azaly-0.3.0-images.uzpEET.log`. |
| Source preservation | `git diff --check` passed. The original blueprint and course HTML Git hashes match `HEAD`. SHA-256 of the supplied sign-in mockup remains `6d8193c1eb8fea093ce1059dcb38133f61d321146733b044a5034794ccacd48e`. |

The local `.env` has no invitation mail credentials. The isolated browser runner uses a loopback mail capture service. Production setup requires a verified sender, API key, reachable mail endpoint, and the canonical HTTPS origin. See the [invitation setup](README.md#provision-accounts-by-invitation).

## Phase 5 — Reusable assessments and Guided Labs

Scope approved from the `v0.3.0` baseline at `4ab5e4e`. Migration `0007_assessments_guided_labs` adds an author-scoped question bank, Guided Lab attempts, and immutable review records. The course builder copies reusable questions into drafts and freezes the copies and bilingual Guided Lab templates on publication. Learners work against their pinned revision. A submitted attempt keeps the original self-reported evidence and checkpoints alongside the instructor’s separate decision. Application policies and scoped PostgreSQL functions enforce ownership and provenance.

| Check | Observed result |
| --- | --- |
| Design and review | Ran UI/UX Pro Max product search with `--rtl` and Next.js stack search with `--stack nextjs`. Used the existing builder and player styles for the new views. Reviewed labels, keyboard controls, form feedback, reading direction, and code scrolling against the bundled Web Interface Guidelines. |
| Initial migration and build | Applied SQL migrations `0000` through `0007` on a fresh PostgreSQL 17 container. The first complete gate attempt passed lint, types, unit tests, builds, and migration replay. The new rollback-only SQL test exposed a JSONB operator-precedence error in bank validation. Added parentheses and verified the Phase 5 permissions test on a fresh isolated PostgreSQL instance. Initial log at `test-results/azaly-phase5.QaD1hA.log`. |
| Upgrade and metadata | A separate isolated upgrade from `0006` to `0007` retained seeded users, credential hashes, and sessions and kept direct registration denied. `pnpm db:generate` with the new Drizzle snapshot reported no schema changes. |
| Browser retry | The second isolated run passed 28 unit tests, all rollback-only permission tests, HTTP auth smoke, and all 14 prior browser tests. The new journey exposed an unstable control label after editing a Guided Lab textarea. Associated each textarea with an explicit label and restarted the gate. Log at `test-results/azaly-phase5.NVM0lV.log`. |
| Final WSL gate | `bash infra/verify-phase5.sh` exited 0 in `academy-phase5-40ebe7dde078`. The frozen dependency build, zero-warning ESLint, type checking, production builds, 28 Vitest tests, migration replay through `0007`, four rollback-only SQL permission suites, closed-registration and restart smoke tests, and 15 Chromium tests passed. Log at `test-results/azaly-phase5.P6NpgD.log`. |
| Phase 5 browser coverage | Verified the question bank, builder, review queue, and player in Arabic and English, Light and Dark, at 320px and 1280px. The player also passed at 375px. Verified keyboard focus on scrollable LTR code, a bilingual quiz and lab publication, grading with the original published key after a bank edit and archive, saved checkpoints and evidence across reload and sign-in, and the separate instructor review. Direct HTTP checks rejected guest access, cross-scope requests and forged provenance. |

**Phase 5 WSL verification gate passed.** The runner used a new Compose project and volume. The Phase 5 changes are in the working tree. The released `v0.3.0` baseline and existing development volume remain outside this run.

### Phase 5 changed files

| Area | Files |
| --- | --- |
| Localized routes and styles | `app/[locale]/builder/page.tsx`, `app/[locale]/guided-reviews/page.tsx`, `app/[locale]/question-bank/page.tsx`, `app/[locale]/styles.css` |
| Shared UI | `app/_components/content-request.ts`, `app/_components/course-builder.tsx`, `app/_components/guided-lab-authoring.tsx`, `app/_components/guided-labs.tsx`, `app/_components/learning.tsx`, `app/_components/ordered-fields.tsx`, `app/_components/question-bank.tsx` |
| HTTP | `app/api/content-response.ts`, `app/api/guided-reviews/route.ts`, `app/api/learning/guided-labs/route.ts`, `app/api/question-bank/route.ts` |
| Domain | `src/features/assessment/copy.ts`, `src/features/assessment/policy.ts`, `src/features/assessment/service.ts`, `src/features/authoring/policy.ts`, `src/features/authoring/service.ts`, `src/features/guided/copy.ts`, `src/features/guided/policy.ts`, `src/features/guided/service.ts`, `src/features/identity/return-path.ts`, `src/features/learning/service.ts` |
| Database | `src/db/authoring-schema.ts`, `src/db/authoring.ts`, `src/db/learning-schema.ts`, `src/db/learning.ts`, `src/db/migrations/0007_assessments_guided_labs.sql`, `src/db/migrations/meta/0007_snapshot.json`, `src/db/migrations/meta/_journal.json` |
| Verification | `infra/compose.dev.yaml`, `infra/verify-phase4.sh`, `infra/verify-phase5.sh`, `tests/e2e/identity.spec.ts`, `tests/e2e/phase5.spec.ts`, `tests/e2e/test-accounts.ts`, `tests/integration/phase5-permissions.sql`, `tests/unit/phase5.test.ts` |
| Documentation | `ACCEPTANCE_TESTS.md`, `ARCHITECTURE.md`, `CODEX_HANDOFF.md`, `DATA_MODEL.md`, `PLANS.md`, `SECURITY_THREAT_MODEL.md` |

### Azaly LMS v0.4.0 release preparation

Set `package.json` to `0.4.0`. The localized footer and its Playwright check both read the manifest. The version search found no tests or documentation that treated `0.3.0` as the current footer version. CI and local acceptance now use `bash infra/verify.sh`, which delegates to the Phase 5 runner. The Phase 2–5 runner hashes match the checkout before release preparation.

| Command or check | Observed result |
| --- | --- |
| `bash infra/verify.sh` | Exited 0 on WSL2 in `academy-phase5-847bb4b870b2`. The standalone image reported `0.4.0`. Frozen install, lint, type checking, production builds, 28 Vitest tests, migration application and replay, four rollback-only SQL permission suites, authentication smoke and restart persistence, and 15 Chromium tests passed. Chromium verified the release footer in both locales and ran the complete Phase 5 journey. Log at `test-results/azaly-0.4.0-verify.uPrJ0u.log`. |
| `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml run --rm --build migrate` | Exited 0. Drizzle's migration count increased from 7 to 8, and the database recorded the SHA-256 of `0007_assessments_guided_labs.sql` exactly once. |
| `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` | Exited 0. The rebuilt service reported package version `0.4.0`. The original PostgreSQL container and its `academy-dev_postgres-data` volume were retained. Both Compose commands are in `test-results/azaly-0.4.0-dev.MDY82c.log`. |
| HTTP probes and localized home pages | `/api/health` returned HTTP 200 with `{"status":"ok"}`. `/api/ready` returned HTTP 200 with `{"status":"ready"}`. `/ar` and `/en` returned HTTP 200 and rendered the localized footer with `0.4.0` in LTR text. The Arabic page was RTL and the English page was LTR. |
| `git diff --check`, Bash syntax, and CI YAML checks | Passed. The workflow's pre-migration HTTP 503 check and Compose restart persistence check match the previous workflow. |

Release changes are uncommitted on `feat/phase5-release`. GitHub-hosted **Foundation checks** await a push, and the `v0.4.0` tag requires operator approval.

## Phase 6 — Curated Prometheus and Grafana learning path

Based on `main` at `74ee72b` (`v0.4.0`). The curated Arabic and English course spans observability, collection, PromQL, Grafana, alerts, and a recovery capstone. It contains seven modules, 14 lessons, 12 bank questions in four assessments, and four Guided Labs. The import stages a private draft, and an explicit publish writes the first immutable snapshot. PostgreSQL schema and runtime grants remain at migration `0007`.

Content and examples were reviewed against the offline course and blueprint, the [Prometheus query function documentation](https://prometheus.io/docs/prometheus/latest/querying/functions/), [Prometheus alerting rules](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/), [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/), and [Grafana No Data and Error states](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rule-evaluation/nodata-and-error-states/).

Ran UI/UX Pro Max searches for `'online course' --domain product --rtl`, `'education dark mode' --domain style --rtl`, and `'server components accessibility' --stack nextjs`. The player uses the existing light and dark tokens, a course outline that mirrors on wide screens, a localized jump link, and keyboard-focusable LTR code. Reviewed the player and Guided Lab changes against the bundled Web Interface Guidelines for keyboard access, focus visibility, labels, feedback, reading direction, and reflow.

| Check | Observed result |
| --- | --- |
| Initial `bash infra/verify.sh` | Exited 1 in `academy-phase6-255cb8a6adae` after npm timed out downloading the pinned Next.js and SWC tarballs. The Docker dependency layer now has a reusable pnpm store cache. The frozen install still checks package policy and integrity. The retry reused all 454 packages from the matching v0.4.0 lockfile and passed the policy check for 636 entries. Initial log at `test-results/azaly-0.5.0-verify.yOGzQf.log`. |
| Isolated browser preflight | The initial 320px check found a bank-question selector that expanded the builder to 632px. After constraining native selects and label grids, the browser passed the layout matrix and reached review. An identical review retry returns the original record. The test now separately requires an HTTP 409 for changed feedback. |
| Practice configuration preflight | The separate practice project passed `promtool check config`, `promtool check rules`, `amtool check-config`, both healthy scrapes, the fixture ratio and p95, the recording rule, Grafana’s provisioned data-source health check, and the pending, firing, delivery, and recovery sequence. |
| Offline references | Compared `git hash-object` to `git rev-parse HEAD:<path>` for both tracked HTML files and the blueprint. The original Git blobs match `74ee72b`, with `550f5054c11b1de3abda2388fdd73ea1412de503` for the sign-in mockup, `359c501ddec0f20cdb19625fafec953d53d8cbb8` for the course HTML, and `b91de5c053daf67eca0888c4d4107be748483afb` for the blueprint. |
| WSL restart recovery | Two in-progress runs stopped during browser startup when WSL restarted. Recovered the intact `PLANS.md` text and restaged it after detecting an empty uncommitted Git object. `git fsck --full --no-dangling` and the baseline reference hash checks passed. Removed the interrupted verification containers while retaining their isolated database volumes. |
| Final `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase6-1db8df03e699`. Frozen dependencies, ESLint, TypeScript, production builds, 30 Vitest tests, migration application and replay through `0007`, five rollback-only SQL permission suites, closed-registration and restart smoke checks, and all 16 Chromium tests passed. The practice project passed its configuration, scraping, PromQL, Grafana data-source, and Alertmanager delivery and recovery checks. Log at `test-results/azaly-0.5.0-verify.53HET7.log`. |
| Phase 6 browser checks | Checked public catalog, course details, player, builder, question bank, and review queue in Arabic and English at 320px and 1280px in both themes. Verified mirrored desktop navigation, a keyboard jump to the current lesson, visible focus and horizontal scrolling on LTR examples, labeled quiz and lab controls, and completion feedback. The journey confirmed draft exclusion, idempotent publication, persistent enrollment and progress, server grading with private keys, and the scoped instructor review alongside the original learner evidence. |
| `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml run --rm --build migrate` | Exited 0 against the existing v0.4.0 database. The migration count remained eight. Before and after hashes of users, credentials, and sessions matched. |
| `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml run --rm migrate pnpm db:seed:prometheus-grafana draft` and `publish` | Staged the course under the existing Owner and verified it had no published revisions. Publishing created one revision with both catalog translations. Repeating publish reported the existing publication. |
| `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml up -d --build --wait dev` | Exited 0 with the original PostgreSQL container and `academy-dev_postgres-data` volume. Both HTTP probes and public course pages returned 200. The Arabic RTL and English LTR home pages displayed version `0.5.0` in LTR text. Direct registration returned HTTP 404. Log at `test-results/azaly-0.5.0-dev.65uIUj.log`. |

## Phase 7 — Isolated NGINX Real Lab pilot

Started from the `v0.5.0` merge at `b977aba` and fast-forwarded the feature branch to `main` at `8b99bdb` when the upstream Docker cache change landed. The workspace queues provision, check and destroy jobs in the additive `real_lab` schema. A separate bridge and controller enforce scoped access and run the approved NGINX exercise with two loopback upstreams. The application version is `0.6.0`.

Ran UI/UX Pro Max searches for `'online course' --domain product --rtl`, `'dark mode' --domain style --rtl`, and `'server components accessibility' --stack nextjs`. The design uses the existing Azaly LMS palette and typography with a two-column configuration and preview workspace on wide screens. Reviewed the changed UI against the bundled Web Design Guidelines for keyboard focus, labels, feedback, reading direction, and resizing.

| Check | Observed result |
| --- | --- |
| Additive SQL preflight | A fresh PostgreSQL 17 project applied and replayed migrations through `0008`. The rollback-only SQL suite passed role separation, cross-learner and cross-session denial, idempotent starts, one-use grants, and rejection of a stale checker result after expiry. |
| Targeted Chromium | The Phase 7 Playwright journey passed against the running bridge, controller, and NGINX sandbox. It checked the AR/EN Light/Dark 320px and 1280px matrix, LTR configuration and preview, keyboard focus, failed and successful live verification, cross-session denial, stop, reset, expiry, and sign-out cleanup. Log at `test-results/azaly-0.6.0-preflight.qiixs2.log`. The subsequent host inspection found that `docker compose ps -q` excluded the stopped bridge. The inspector now includes stopped services. |
| Standalone sandbox | The pinned NGINX container returned the green response, applied the blue route, and exited and removed itself at its deadline. Configuration is restricted to the two sandbox-loopback destinations. |
| Host recovery | A parallel preflight exhausted the Docker host's default IPv4 pool. The lab-control network now uses a small private subnet, and the gate chooses one outside existing Docker allocations. WSL later restarted during verification. Removed the abandoned isolated containers and networks and retained their database volumes. Git integrity, whitespace, and offline reference blob checks passed. |
| First complete `bash infra/verify.sh` | Exited 0 in `academy-phase7-a33a2e76f007` with 37 Vitest tests, 17 Chromium tests, migration replay and six PostgreSQL permission checks. The Phase 6 practice stack passed. Host inspection verified sandbox limits and lack of routes, orphan reconciliation after controller restart, and automatic removal with both control services offline. Log at `test-results/azaly-0.6.0-verify.mVlfwY.log`. |
| Updated-baseline WSL retry | `bash infra/verify.sh` passed all 37 unit and 17 Chromium tests in `academy-phase7-8bd0753f166e`. Docker ran out of default address ranges when the Phase 6 practice project requested its bridge. Removed 12 unused networks from disposable test projects after checking container references and active endpoints. Retained the existing development networks, containers, and volumes. Log at `test-results/azaly-0.6.0-verify.HmcDhf.log`. |
| WSL rerun after network cleanup | `bash infra/verify.sh` exited 0 in `academy-phase7-4aa2ca2ac31c`. The Phase 6 practice stack and the Phase 7 isolation, recovery and expiry checks passed alongside the full browser and SQL suites. The BuildKit cache steps ran with the configuration from `main`. Log at `test-results/azaly-0.6.0-verify.ckajUt.log`. |
| Development migration and rebuild | `docker compose -p academy-dev -f compose.yaml -f infra/compose.dev.yaml run --rm --build migrate` increased the migration count from eight to nine. Built `lab-sandbox`, provisioned the separate bridge login, and added `-f infra/compose.lab.yaml --profile lab-local` and the local lab environment to the Compose `up -d --build --wait lab-controller lab-bridge dev` command. The original PostgreSQL container and `academy-dev_postgres-data` volume remained in use. Fingerprints matched for users, credentials, sessions, invitations, courses, versions, drafts and snapshots. Both health endpoints returned 200, `/ar` and `/en` displayed `0.6.0`, guest lab routes returned 307, and direct registration returned 404. Log at `test-results/azaly-0.6.0-dev.hlHiUl.log`. |
| Final `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase7-328fb128ede2`. Passed lint, TypeScript, production builds, 37 Vitest tests, 17 Chromium tests, all six PostgreSQL permission suites, the v0.5.0 upgrade rehearsal, and the Phase 6 practice stack. The worker rejected a delayed edit after a successful check and continued serving the verified route. The isolation, orphan reconciliation and offline expiry checks all passed. After the exit trap, neither the gate nor its practice project had any containers or networks remaining. Log at `test-results/azaly-0.6.0-verify.3x0P5V.log`. |
| Migration and reference consistency | `drizzle-kit generate --name=phase7_consistency` on a scratch copy found no pending schema changes. `git diff --exit-code origin/main` for the two preserved HTML files, the blueprint, the earlier migrations and `pnpm-lock.yaml` confirmed those files match `main`. Both reference HTML Git blob IDs matched their baseline IDs. |

## Automated delivery

Started `chore/auto-delivery-pipeline` from `main` at `15b8be8`. The repository already allowed auto-merge and required the GitHub Actions `verify` check for pull requests to `main`. The package remained at `0.6.0` and `origin` had no `v0.6.0` tag when the branch started.

| Check | Observed result |
| --- | --- |
| Release workflow smoke test | Parsed the workflow and ran `bash -n` and the extracted release step against a disposable bare Git remote. The step pushed an annotated bot tag at the supplied commit before invoking a stand-in `gh release create`. Replaying the existing tag made no further release call. A valid prerelease with build metadata passed and 15 invalid version inputs failed. Log at `test-results/azaly-auto-delivery-workflow-smoke.log`. |
| `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase7-aeb91d2b6e18`. Passed lint, type checking, production builds, 37 unit tests, 17 Chromium tests, PostgreSQL permission suites, the v0.5.0 upgrade rehearsal, the Phase 6 practice stack, and the Phase 7 isolation and teardown checks. The CI workflow, platform gate, migrations, and package version match the baseline. Log at `test-results/azaly-auto-delivery-verify.VguadG.log`. |

## Phase 8 — Lesson diagrams, assessments and course import

Started `feat/phase8-importer-mermaid-assessments` from `v0.6.0` at `4056694`. Markdown lessons use the existing draft and published snapshot model. The bank and SQL grader support `find_bug`, `cli_recall`, and earlier multiple-choice records. The importer validates local sources offline and applies through the existing authoring login and a live staff session. The package version is `0.7.0`.

Ran UI/UX Pro Max for `'online course' --domain product --rtl`, `'keyboard diagrams responsive quiz' --stack nextjs`, and `'dark mode accessible' --domain style --rtl`. Reviewed the changed builder preview, learner player, and Question Bank against the bundled Web Design Guidelines for visible focus, native controls, status feedback, layout, and LTR practice content.

| Check | Observed result |
| --- | --- |
| Frozen dependencies and schema | Generated the pnpm lockfile and built the frozen Docker dependencies stage. Drizzle generated one nullable draft column. A second `drizzle-kit generate --name=phase8_consistency` in a scratch copy found no pending schema changes. The older SQL migrations and both original HTML files match `v0.6.0`. |
| PostgreSQL preflight | Ran `tests/integration/phase8-permissions.sql` against a disposable database migrated through `0009`. The rollback-only test passed scoped import, draft conflict, unchanged snapshot, grading, and PostgreSQL grant checks. Log at `test-results/azaly-phase8-sql.Su7h2m.log`. |
| Offline CLI smoke test | Ran `node scripts/import-course.ts --dry-run /inputs/lesson.md --slug offline-import --locale en` in the Node 24 development image with Docker networking disabled. It returned `validated` for one module and one lesson. The initial smoke test caught a TypeScript parameter property unsupported by Node's strip-only mode. |
| Initial gate attempt | The production build rejected a narrowed test environment object. The Playwright CLI harness now types that environment as `NodeJS.ProcessEnv`. Log at `test-results/azaly-0.7.0-verify.Xk3x1X.log`. |
| Initial Phase 8 browser run | The cumulative gate passed the 45 unit tests, both upgrade rehearsals, all earlier browser suites and the Phase 8 import and publication steps. The new browser test timed out selecting the bank question type by label text. It now selects the combobox by its accessible name and reports action timeouts sooner. Log at `test-results/azaly-0.7.0-verify.u1jrKS.log`. |
| Targeted Chromium | `pnpm exec playwright test tests/e2e/phase8.spec.ts` exited 0 against a disposable PostgreSQL project. It checked the browser import and draft lifecycle, bank creation and copying, server grading, and the AR/EN Light/Dark matrix at 320px and 1280px across the bank, builder preview, and player. It verified LTR diagrams, snippets, and CLI inputs, live Mermaid images, invalid-source fallback, zoom, and keyboard panning. Log at `test-results/azaly-0.7.0-browser.iYEkkn.log`. |
| Final `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase7-c264d1ed2742`. Lint, TypeScript, production builds, 45 unit tests, 18 Chromium tests, and seven SQL permission suites passed. Both historical upgrades preserved their fixtures. The gate retained the Phase 6 practice and alert checks, Phase 7 worker isolation and cleanup, and closed-registration verification. Log at `test-results/azaly-0.7.0-verify.o5m3h5.log`. |

## Pro Sidebar Workspace

Started `chore/ui-ux-sidebar-workspace` from `v0.7.0` at `5645ea3`. The workspace uses a 256px logical-start sidebar on desktop and a native modal drawer on smaller screens. Locale, theme, and sign-out controls stay in one utility row. Authoring adds navigation to the existing CLI import instructions. The version and the application API, data, and authorization files match the baseline.

Ran UI/UX Pro Max searches for `'online course' --domain product --rtl`, `'dark professional dashboard sidebar' --domain style --rtl`, and `'responsive accessible sidebar navigation' --stack nextjs`. Reviewed native controls, visible focus, reduced motion, LTR technical text, and the mirrored drawer against the bundled Web Design Guidelines. Bundled Noto Sans Arabic after reviewing Linux Chromium's Arabic fallback. [Upstream font and license](https://github.com/notofonts/arabic)

| Check | Observed result |
| --- | --- |
| Cached dependency preflight | Both initial browser builds stopped before Chromium. With `pnpm --config.verifyDepsBeforeRun=error lint`, pnpm reported `EACCES` writing its dependency state when the checkout manifests were newer than the cached install. The Dockerfile keeps the manifest files from the frozen install stage in the source builds. The version and lockfile hashes match `v0.7.0`. Logs at `test-results/azaly-sidebar-browser.7cemQo.log` and `test-results/azaly-sidebar-browser.qWBK2q.log`. |
| Browser layout preflight | With the manifest-copy fix, Chromium ran. The guest routes and drawer passed. The four-label authoring row overflowed by 24px at mobile width. The existing builder link now sits beside the three authoring destinations. Log at `test-results/azaly-sidebar-browser.Pl2hVb.log`. |
| Focused Chromium | `pnpm exec playwright test tests/e2e/public.spec.ts tests/e2e/sidebar-workspace.spec.ts` passed all eight tests. The new coverage verifies English and Arabic, Light and Dark, 390×844, 1280×800 and 1440×900 across the shell, dashboard, profile, catalog, authoring and user management routes. The utility row and authoring pills fit without wrapping. Drawer alignment, keyboard focus restoration, Escape, and backdrop dismissal passed. Log at `test-results/azaly-sidebar-browser.Dhgt1J.log`. |
| First cumulative browser pass | The existing identity tests detected a 128px sign-in centering shift on desktop and 5px of overflow on the Arabic user directory at 320px. The sign-in panel now centers on the viewport, and the utility row uses tighter insets below 350px. Gate and diagnostic logs at `test-results/azaly-sidebar-verify.aNTRiX.log` and `test-results/azaly-sidebar-identity.1Mivcs.log`. |
| Final `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase7-e16d908c20d3`. Lint, TypeScript, production builds, 45 unit tests, 20 Chromium tests, seven SQL permission suites, and both historical upgrades passed. The gate confirmed closed registration, Prometheus alert delivery and recovery, and NGINX sandbox isolation and expiry cleanup. Log at `test-results/azaly-sidebar-verify.dYOHbr.log`. |

## Phase 9 — Cross-track knowledge graph and mastery

Started `feat/phase9-knowledge-graph-mastery` from `main` at `f93fef9` on version `0.7.0`. Migration `0010_knowledge_mastery` introduces the private cross-track ontology and a Student-scoped evidence reader. Published content and previously recorded progress supply the fresh mastery calculation. Both workspace routes retain the existing sidebar and localized themes. The package version is `0.8.0`.

Ran UI/UX Pro Max product (`'online course' --domain product --rtl`), style (`'learning dashboard knowledge map' --domain style --rtl`), and stack (`'interactive analytics accessible data visualization' --stack nextjs`) searches. The graph uses the workspace surface for the canvas and pairs mastery colors with status text. The analytics view places the six-domain chart alongside track progress and lists ranked remediation beneath them. Web Design Guidelines review covers native control labels, focus return, alternate-language copy, graph navigation without dragging, zoom, and reflow.

| Check | Observed result |
| --- | --- |
| Drizzle schema preflight | The first migration attempt exited 1 because Drizzle had not emitted the unexported `knowledge` schema. Exported the schema and added its creation and snapshot metadata. `pnpm db:generate --name=phase9_consistency` reported no pending schema changes. Initial log at `test-results/azaly-phase9-migration.hnwFKq.log`. |
| PostgreSQL preflight | A disposable Compose database applied and replayed the migration. `tests/integration/phase9-permissions.sql` exited 0 and rolled back its fixtures. It checked private ACLs, edge constraints, distinct learner enrollments, a withdrawn pinned revision, all three question types, trusted lab provenance, and excluded private fields. Log at `test-results/azaly-phase9-sql.I0G5uW.log`. |
| First browser preflight | TypeScript caught a Guided Lab deep-link anchor applied to the staff review card. Scoped the anchor to the learner card. Log at `test-results/azaly-phase9-browser.3iQat5.log`. |
| Focused Chromium | `pnpm exec playwright test tests/e2e/phase9.spec.ts` exited 0 in `academy-phase9-browser-d978274d` after lint, type checking, 50 unit tests, and a standalone build. Chromium exercised both themes and locales at the three requested viewport sizes, dual-language concept details, graph filters and panning, and learner-isolated remediation after quiz and lab changes. Log at `test-results/azaly-phase9-browser.Bl8tJp.log`. |
| Visual Chromium review | Inspected the English Light graph at 1440×900 and the Arabic Dark analytics and open concept drawer at 390×844. Confirmed that status text accompanies color, the chart has a readable keyed list, and the drawer contains both language definitions with the technical graph canvas kept LTR. Capture log at `test-results/azaly-phase9-visual.QqGPoc.log`. |
| First cumulative gate | All 21 Chromium tests passed. The earlier Phase 6 persistence check failed because Phase 9 had already added another enrollment to its curated course. Moved the Phase 9 browser journey after the Phase 6 checks and retained the original SQL assertions. Log at `test-results/azaly-phase9-verify.GHnldE.log`. |
| Practice runner preflight | The next complete attempt passed the Phase 6 persistence check. The practice runner rejected the new disposable Phase 9 project name before reading the configuration. Allowed the Phase 9 prefix alongside the existing Phase 6 and 7 prefixes. Log at `test-results/azaly-phase9-verify.NecbnB.log`. |
| Mastery navigation preflight | The practice checks passed. Chromium showed 46% from the previous analytics visit after a Guided Lab submission. The retained isolated database confirmed the learner’s `SELF_REPORTED` lab and latest quiz result. The two mastery destinations now request a fresh document on entry and refresh a browser-restored page. The browser test checks the next lesson link and the expected 64% score. Log at `test-results/azaly-phase9-verify.M9IK1b.log`. |
| Freshness and host-clock preflights | The revised learner journey passed twice in a disposable browser process. A third immediate repeat received HTTP 429 from the existing sign-in limiter (`test-results/azaly-phase9-freshness.EYUvIP.log`). A separate cumulative attempt stopped at the unchanged Phase 6 grade-order assertion. Its retained test database contained all five grades. The third transaction had an earlier `graded_at` than the first, and WSL's journal recorded backward clock adjustments. Gate log at `test-results/azaly-phase9-verify.F1EzEv.log`. |
| Final `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase9-ea1e69a12953`. Lint, TypeScript, production builds, 50 unit tests, 21 Chromium tests, and eight SQL permission suites passed. All three upgrade rehearsals preserved their fixtures. Closed registration, the Prometheus and Grafana practice stack, NGINX isolation and cleanup, and fresh learner-scoped remediation passed. Log at `test-results/azaly-phase9-verify.BqP4Y6.log`. |
| Source preservation | The two offline HTML references, original blueprint, earlier migration SQL and snapshots, existing tests, lockfile, Dockerfile, and GitHub workflows match the baseline. `git diff --cached --check` passed. |

## Phase 10 — Server-side AI mock technical interviewer

Started `feat/phase10-ai-mock-interviewer` from `main` at `3ff9302`, tagged `v0.8.0`. The initial GitHub lookup failed in the WSL resolver. Retried the fast-forward-only pull using a separately resolved GitHub address and its normal SSH host key. The remote and local baseline matched. The package version is `0.9.0`.

Ran UI/UX Pro Max for `'online course' --domain product --rtl`, `'technical interview accessible workspace' --domain style --rtl`, and `'accessible interview form' --stack nextjs`. The interviewer uses the workspace palette and typography, a transcript with speaker labels, and a history panel on the logical end. Reviewed the changed controls for keyboard order, programmatic focus, accessible labels and status, bidirectional text, and reflow against the bundled Web Design Guidelines.

| Check | Observed result |
| --- | --- |
| Fresh schema and Phase 10 PostgreSQL checks | Applied and replayed `0011_mock_interviews` in disposable PostgreSQL. The initial migration caught a syntax error in the PL/pgSQL budget expression. After correction, `tests/integration/phase10-permissions.sql` passed and rolled back. Verified routine owner and ACLs, published-only grounding, learner isolation, lease and stale-turn behavior, token reservations and per-user rate limits. Logs at `test-results/azaly-phase10-sql-preflight2.log` and `test-results/azaly-phase10-browser-layout.log`. |
| Code preflight | `next typegen`, `tsc --noEmit`, `eslint . --max-warnings=0`, and `vitest run` passed using the cached development image. All 57 unit tests passed. Log at `test-results/azaly-phase10-code-preflight.log`. |
| Frozen dependencies | Initial Docker builds stalled on npm registry DNS lookups. Primed the BuildKit package cache with the ordinary frozen install using a separately resolved registry address. All 651 installed packages came from the existing content cache. The lockfile and dependency policies stayed the same. Log at `test-results/azaly-phase10-dependency-cache.log`. |
| Drizzle consistency | `pnpm db:generate --name=phase10_consistency` on a scratch copy reported no pending schema changes. Log at `test-results/azaly-phase10-schema-consistency.log`. |
| Focused Chromium | `playwright test tests/e2e/phase10.spec.ts` passed with the isolated Gemini stub. Verified question and answer persistence, malformed scorecard recovery, learner-isolated mastery and remediation, keyboard focus, and both themes and languages at 390×844, 1280×800, and 1440×900. The first pass found overflowing Arabic history labels at 1280px. The panels and history buttons now allow long text to wrap inside the grid. Log at `test-results/azaly-phase10-browser-final.log`. |
| Visual review | Inspected Chromium captures at Arabic Dark 390×844 and English Light 1440×900. Corrected the inherited code foreground for Light mode and reran the full interview browser journey successfully in `test-results/azaly-phase10-contrast.log`. |
| GitHub gate | `gh api repos/Mahmoud-elazaly/Azaly_LMS/rules/branches/main` reported the required `verify` check with strict status checks. Auto-merge and merge commits are enabled. |
| Browser asset scan | Searched the standalone build’s `.next/static` bundle for the Gemini environment variable, credential header, and test credential. None appeared in client assets. |
| Cumulative `bash infra/verify.sh` on WSL2 | Exited 0 in `academy-phase9-5594ace51b36` with lint, TypeScript, production builds, 57 Vitest tests, 22 Chromium tests, nine PostgreSQL permission suites, and four historical upgrade rehearsals. Closed registration, the Prometheus and Grafana practice stack, and the NGINX isolation, reconciliation, and offline expiry checks passed. The final interview browser build included the contrast correction. A temporary local Compose overlay supplied registry and Debian host mappings for Docker builds to work around WSL DNS. Log at `test-results/azaly-phase10-verify.log`. |
| Source preservation | Compared both original HTML files, the architecture blueprint, migration SQL through `0010`, the lockfile, and GitHub workflows to `v0.8.0`. Their contents matched. `git diff --cached --check` passed. |

## Application handover refresh

On 2026-11-26, refreshed [CODEX_HANDOFF.md](CODEX_HANDOFF.md) for the software architect, software lead, and orchestrator using the released Phase 10 baseline. Added the maintenance rule to [AGENTS.md](AGENTS.md#maintaining-the-handover).

| Check | Observed result |
| --- | --- |
| Documentation checks | `git diff --check` passed. A Python check resolved 78 repository-relative links, heading anchors, and feature paths across the handover and agent instructions. |
| Read-only development smoke | Queried the local HTTP routes and counted the applied Drizzle migrations. The database had 12 applied migrations. Health, readiness, and both locale pages returned HTTP 200, with footer `0.9.0` in both locales. Direct email registration returned 404 and guest interview history returned 401. The Gemini key remains unset in development. |

## Phase 11 — Production Readiness, Security & Release Hardening

Started `release/v1.0.0` from the synced `v0.9.0` release at `dc3193b` and carried forward the local handover commit `7392074`. Reviewed the Hybrid Architecture MVP blueprint, handover, roadmap, data model, threat model, acceptance criteria and lab architecture before implementation. `package.json` is set to `1.0.0`.

| Check | Observed result |
| --- | --- |
| Baseline SQL audit | PostgreSQL catalog inspection found six identity definer routines owned by the migration login. Each already used `search_path = pg_catalog` and excluded PUBLIC execution. |
| SQL preflight | Applied migrations through `0012_identity_definer_hardening` to an isolated Compose database and ran `tests/integration/phase11-permissions.sql`. The role, owner, search-path and ACL check passed. Log at `test-results/azaly-phase11-sql-preflight.log`. |
| Code preflight | `next typegen`, `tsc --noEmit`, ESLint and all 60 Vitest tests passed in the cached development image. Log at `test-results/azaly-phase11-code-preflight.log`. |
| Release retry rehearsal | Executed the workflow's Bash step with a disposable bare Git origin and a controlled GitHub CLI stand-in. The first publish stopped after tag push, the next invocation published the existing annotated tag, and the third invocation exited successfully without recreating the release. Log at `test-results/azaly-phase11-release-preflight.log`. |
| Host interruption | WSL restarted while the first full gate and the focused browser build were running. Their logs end during build, and neither run produced a final result. Restarted the full gate against a fresh isolated project and retained the previous test database volume. |
| First cumulative retry | Replayed `v0.9.0`, passed the expanded SQL checks and HTTPS-origin cookie check, and passed the first browser suites. Phase 5 caught the registration trigger rejecting an Instructor invitation under the new definer. Migration `0012` now permits staff insertion by that scoped owner and retains the active-Owner guard. Added rollback-only checks for assigned role and one-use activation. Log at `test-results/azaly-phase11-verify-resumed.log`. |
| Focused production-boundary check | Built the standalone app after the trigger correction. The SQL checks, HTTPS-cookie check, and three Chromium tests passed. The browser exercised a denied impersonated session, bounded request parsing, the shared sign-in limit, and the mock interview journey across both locale directions and System preferences. Log at `test-results/azaly-phase11-focused.log`. |
| Drizzle and documentation consistency | A scratch `pnpm db:generate --name=phase11_consistency` reported no pending schema changes. The docs check resolved 55 relative links and anchors. `git diff --check` passed. |
| Real Lab layout preflight | The next cumulative run passed Phase 5, then the expanded Phase 7 theme loop hit the existing gateway quota of 20 grants per 30 seconds. The loop now switches theme in the open workspace and retains the preview, keyboard, layout and lifecycle assertions. Log at `test-results/azaly-phase11-verify-final.log`. |
| Focused Real Lab regression | A fresh disposable stack passed `playwright test tests/e2e/phase7.spec.ts`. Chromium switched all four theme cases in place, checked LTR technical fields and preview, and completed the protected lab lifecycle. Log at `test-results/azaly-phase11-lab-focused.log`. |
| Final cumulative `bash infra/verify.sh` | Exited 0 in `academy-phase9-336e9abc881e`. Passed lint, type checking, production builds, 60 Vitest tests, 24 Chromium tests, 10 PostgreSQL permission suites, and five historical upgrade rehearsals. HTTPS-configured cookies, the browser credential scan, closed registration, both locale directions in Light, Dark, and System, the Prometheus practice stack, and NGINX isolation, reconciliation, and cleanup passed. Local Docker builds used a temporary build-only DNS overlay. Log at `test-results/azaly-phase11-verify-complete.log`. |
| Source preservation | Compared migration SQL through `0011`, the lockfile, and the original HTML files to `v0.9.0`. Their contents matched. The required GitHub status remains `verify`. |
| Published `v1.0.0` | Armed `gh pr merge --auto --merge --delete-branch`. The required `verify` check passed and PR #10 merged at `f00e4812eb719503a51aeafa0ff6a061e96d2816`. Switched to `main`, ran `git pull --ff-only origin main` and `git fetch --tags --prune`, and deleted the local release branch. Verified the annotated tag and its origin target with `git ls-remote --tags origin` and the published release with `gh release view v1.0.0`. [PR](https://github.com/Mahmoud-elazaly/Azaly_LMS/pull/10) · [CI](https://github.com/Mahmoud-elazaly/Azaly_LMS/actions/runs/45833072471) · [Release](https://github.com/Mahmoud-elazaly/Azaly_LMS/releases/tag/v1.0.0) |
| Development deployment | Used the `academy-dev` Compose project with `compose.yaml`, `infra/compose.dev.yaml`, and the existing Real Lab overlay. Validated a `pg_dump -Fc` archive with `pg_restore --list`, ran `run --rm --build migrate`, checked the definer ACLs, and ran `up -d --build --wait dev`. Verified the original PostgreSQL container and `academy-dev_postgres-data`, 13 migrations, both HTTP 200 health probes, both `1.0.0` footers, registration 404, and guest interview history 401. Restored the approved sandbox image and checked the controller. Log at `test-results/azaly-phase11-dev.log`. |

## Phase 12 — Multi-track Real Labs expansion

Branched from synced `main` at `0395448`, which included the `v1.0.0` release and its verified handover. Used a separate linked worktree to keep the running development bind mounts on the released source. Reviewed the blueprint, handover, data model, threat model, acceptance criteria, and worker lifecycle before implementing.

The UI keeps the existing layout, focus controls, and theme tokens. The template choice has a locale-aware URL. Ran the repository's UI/UX Pro Max product search for `online course` with `--rtl`. The Next.js search for `real lab accessible editor` returned no matching entry. Reviewed native control labels, status announcements, keyboard reachability, LTR input and output, and reflow against the bundled Web Interface Guidelines.

| Check | Observed result |
| --- | --- |
| Baseline sync | `git pull --ff-only origin main` reported the local main branch was current. |
| Code preflight | `pnpm typecheck`, `pnpm lint`, and `pnpm test` passed in the development image, with 65 unit tests. Log at `test-results/phase12-code-preflight.log`. |
| PostgreSQL preflight | Applied all migrations to disposable PostgreSQL and ran `psql -X -v ON_ERROR_STOP=1` with `tests/integration/phase12-permissions.sql`. The ACL, shared learner cap, idempotency, exact checker, and private mastery checks passed and rolled back. Log at `test-results/phase12-sql-preflight.log`. |
| Sandbox preflight | Built the `lab-sandbox` target, ran both new templates with network mode `none`, and checked the real file modes and loopback counter responses before and after applying the allowed settings. Log at `test-results/phase12-sandbox-preflight.log`. |
| Source preservation | Compared the migration SQL and snapshots through `0012`, the frozen dependency lockfile, and original HTML against the baseline. Their contents matched. `git diff --check` passed. |
| First cumulative run | Upgrades through Phase 12, the SQL boundary checks, and the NGINX browser regression passed. The Phase 9 graph selector matched both Prometheus concepts. Scoped the selector to the original concept's exact visible title and retained the remaining assertions. Log at `test-results/phase12-verify.log`. |
| GitHub branch gate | Confirmed strict required status checks for `main` with `gh api repos/Mahmoud-elazaly/Azaly_LMS/rules/branches/main`. The required context remains `verify`. |
| Focused Chromium | `playwright test tests/e2e/phase9.spec.ts tests/e2e/phase12.spec.ts` passed all three tests on an isolated migrated stack. Both added templates produced failed and verified results, retained verified evidence after teardown, denied access from another learner, and updated only the owner's mastery and remediation. The browser checked both locales and themes at all three widths. Log at `test-results/phase12-browser-focused.log`. |
| Drizzle consistency | Ran `pnpm db:generate --name=phase12_consistency` on a scratch checkout of the schema and migrations. Drizzle reported no pending schema changes. Log at `test-results/phase12-schema-consistency.log`. |
| Final cumulative `bash infra/verify.sh` | Exited 0 in `academy-phase9-aeea6ef53b88`. Passed lint, TypeScript, production builds, 65 unit tests, 26 Chromium tests, eleven PostgreSQL permission suites, and six historical upgrade rehearsals. Both new sandboxes retained the worker isolation limits and self-removed at expiry with the bridge and controller stopped. Earlier closed-registration, practice stack, and NGINX lifecycle and isolation checks passed. Log at `test-results/phase12-verify-final.log`. |
| Release tree recheck | `bash infra/verify.sh` exited 0 again in `academy-phase9-1108083062c8`. Compared the verified feature tree to the release tag and confirmed they matched. Log at `test-results/phase12-release-recheck.log`. |
| Published `v1.1.0` | Armed `gh pr merge --auto --merge --delete-branch`. The required `verify` check passed and PR #12 merged at `41ed76e9423f17175e514459a876c7f3945977d5`. Ran `git pull --ff-only origin main` and `git fetch --tags --prune` and confirmed the annotated origin tag and published release. [PR](https://github.com/Mahmoud-elazaly/Azaly_LMS/pull/12) · [CI](https://github.com/Mahmoud-elazaly/Azaly_LMS/actions/runs/46091580033) · [Release](https://github.com/Mahmoud-elazaly/Azaly_LMS/releases/tag/v1.1.0) |
| Development deployment | Validated a `pg_dump -Fc` archive with `pg_restore --list`. Ran the existing Compose migration service, built the `lab-sandbox` target, approved its local image ID, and rebuilt the controller and bridge before rebuilding `dev`. Verified the original PostgreSQL container and volume, 14 migrations, all three lab concept mappings, both HTTP 200 probes, both `1.1.0` footers, registration 404, and unauthenticated lab access 401. A connection reset during startup interrupted the first smoke probe. The retry confirmed the migrated stack was ready. Logs at `test-results/phase12-deploy.log` and `test-results/phase12-deploy-retry.log`. |

## DevOps platform foundation

Work started from `3f530c4` on `feat/devops-platform-foundation` in a separate worktree. The discovery map tracks the supplied architecture v1.1 and the HTML prototype alongside the current application contracts. [Scope and acceptance coverage](DEVOPS_PLATFORM_IMPLEMENTATION.md)

| Command or check | Observed result |
| --- | --- |
| `git pull --ff-only origin main` | The baseline was already up to date. |
| `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` and Next.js stack search | Reviewed recommendations for navigation, responsive layout, semantics, and interactive controls. |
| First `bash infra/verify.sh` | Exited 1 at ESLint. The Phase 6 browser helper used the reserved Next.js name `module`. Renamed the variable to `moduleToggle` and reran the gate. |
| Second `bash infra/verify.sh` | Exited 0. Lint, typecheck, production builds, 65 unit tests, 26 Chromium tests, eleven SQL permission suites, and 6 historical upgrades passed. The browser checks covered Arabic and English focused Studio and learner flows, Light and Dark layouts at 320 and 1280 pixels, and keyboard navigation. Browser credential isolation, the Prometheus/Grafana practice stack, and lab worker isolation, expiry, and reconciliation also passed. |
| Isolated PostgreSQL restore rehearsal | Ran `pg_dump -U academy -d academy -Fc`, created a fresh database from `template0` in the disposable test project, and ran `pg_restore -U academy --exit-on-error -d <restore-database>`. Fingerprints matched for course revisions, translations, snapshots, and enrollments. Verified catalog-reader and learner-runtime access boundaries on the restored data. Removed the disposable restore database. |
| Running `academy-dev` baseline | `/api/health`, `/api/ready`, `/ar`, and `/en` returned HTTP 200. Both locales displayed `1.1.0`. `academy-dev_postgres-data` was present. |
| Chromium course landing check in System theme | Loaded the published course in Arabic and English using both system color preferences at 390×844, 1280×800, and 1440×900. All 12 views returned HTTP 200, had the correct page direction and color scheme, and showed both languages with no page overflow. |
| `git diff --check` | Passed. |

The rehearsal covered synthetic data and existing test cluster roles. Full environment recovery, including role recreation, remains open. The foundation uses the existing migrations. Approval of the migration and risk plan and verification of the full Prometheus/Grafana slice remain open.


## DevOps platform P0 vertical slice

Synced `main` at `3f530c4` with `git pull --ff-only origin main`, created `feat/devops-platform-p0` from that checkout in an isolated worktree, and brought forward the locally verified Studio and Learn foundation. The P0 slice uses the existing Markdown block shape to add bilingual Docker port-publishing practice. [Scope and acceptance coverage](DEVOPS_PLATFORM_IMPLEMENTATION.md)

| Command or check | Observed result |
| --- | --- |
| `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` and Next.js stack search | Reviewed responsive learner and Studio controls and kept the simulator in a client component. |
| `bash -n infra/verify-phase4.sh` and `git diff --check` | Passed. |
| GitHub rules for `main` | The active ruleset requires a pull request and the `verify` status check. |
| First `bash infra/verify.sh` | Exited 1 during build typechecking because a browser fixture variable shadowed the DOM `document` in the viewport assertion. Renamed the fixture variable before rerunning. |
| Second `bash infra/verify.sh` | Exited 0. Lint, typecheck, builds, 71 unit tests, 27 Chromium tests, 11 SQL permission suites, and 6 historical upgrade rehearsals passed. Browser credential isolation, the Prometheus/Grafana practice stack, and lab worker expiry and reconciliation passed. |
| P0 Chromium scenario | Studio draft privacy, focused preview, versioned marker fallback, publication, keyboard feedback, reset, and canonical IDs passed. Both locales passed at 390×844, 1280×800, and 1440×900 under Light, Dark, and both System preferences. Feedback met 4.5:1 contrast. Practice sent no requests to the modeled address and awarded no course credit. |

**Needs verification** for follow-on scope includes independent Egyptian Arabic review, full environment recovery, large-course concurrency benchmarks, and the PromQL portability slice.

### v1.2.0 release and local deployment

| Check | Observed result |
| --- | --- |
| PR and required CI | Armed `gh pr merge 14 --auto --merge --delete-branch`. `gh pr checks 14 --watch --interval 20` exited 0. GitHub marked PR #14 merged at `0740e8083eb66505f5896e9d5efcdd95839d7e95`. [PR](https://github.com/Mahmoud-elazaly/Azaly_LMS/pull/14) · [CI](https://github.com/Mahmoud-elazaly/Azaly_LMS/actions/runs/46173128941) |
| Sync and release | `git pull --ff-only origin main` and `git fetch --tags --prune` passed. Deleted the local feature branch with `git branch -d`. Verified that `v1.2.0` is annotated and points to the merge commit on origin. GitHub reports the release as published. [Release](https://github.com/Mahmoud-elazaly/Azaly_LMS/releases/tag/v1.2.0) |
| Development rebuild | Ran `docker compose -p academy-dev --env-file .env --env-file .env.real-lab.local -f compose.yaml -f infra/compose.dev.yaml -f infra/compose.lab.yaml --profile lab-local up -d --build --wait dev` with exit 0. The release adds no migration. The PostgreSQL and lab worker container IDs matched their pre-deploy values. PostgreSQL retained `academy-dev_postgres-data` and 14 applied migrations. The dev app has no Docker socket mount. |
| Local smoke | `/api/health` and `/api/ready` returned 200. Both locale home pages showed `1.2.0`, and both Docker Mastery course landing pages returned 200. Public sign-up returned 404, guest Real Lab returned 401, and guest Workbench returned 307 to sign-in. |

## Course publication and enrollment visibility

Started from `0740e8083eb66505f5896e9d5efcdd95839d7e95` on `fix/course-publication-visibility` in a separate worktree after `git pull --ff-only origin main` reported it was already up to date.

Read the local catalog, draft, snapshot, translation, and enrollment metadata through PostgreSQL. Docker Mastery Phase 02 had edit version 1, three draft modules, nine quizzes and nine Guided Labs, and zero published revisions. Both public detail routes returned 404. Phase 01 had matching draft and revision 1 content, four modules, ten quizzes, 15 Guided Labs, and both locales. Its two detail routes returned 200. These courses had no local enrollments at the time of inspection. The catalog intentionally shows publication metadata and opens lesson content through an authorized Student enrollment.

The application gap was in status and navigation. Studio's saved document could differ from the snapshot while the header still said Live. The catalog enrollment action could also open a pinned revision in a language available only on a newer revision. Added exact publication status for staff and locale-aware continuation for owned enrollments. Kept draft and learner content boundaries in place.

Ran `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` and the Next.js stack search. The UI reuses existing themed controls and logical layout. `bash -n infra/verify-phase4.sh` and `git diff --check` passed.

| Command or check | Observed result |
| --- | --- |
| `bash infra/verify.sh` | Exited 0. Lint, typecheck, builds, 72 unit tests, 28 Chromium tests, 12 PostgreSQL permission suites, and six historical upgrade rehearsals passed. The credential isolation check, practice stack, and lab-worker expiry and reconciliation passed. |
| Course visibility Chromium scenario | Passed draft privacy, saved changes before republishing, two catalog languages after publication, a pinned learner returning to the English lesson at 100% progress, and a new enrollment seeing the revised lesson, quiz, and Guided Lab. Studio, course detail, and Learn had no horizontal overflow in either locale at 390×844, 1280×800, and 1440×900 under Light, Dark, and both System preferences. The test checked keyboard activation of the continuation link and LTR code in Learn. |
| `tests/integration/course-visibility-permissions.sql` | Passed fixed search paths, scoped execution grants, non-login ownership, and isolation of draft reads and pinned enrollment metadata. |

**Needs verification** for Phase 02 publication remains its signed-in editorial walkthrough, technical and Egyptian Arabic review, and target-VM lab execution. The visibility fix preserves its private draft.

### v1.2.1 release and local deployment

| Check | Observed result |
| --- | --- |
| PR and required CI | `gh pr merge 15 --auto --merge --delete-branch` armed auto-merge. `gh pr checks 15 --watch --interval 20` exited 0 and GitHub reported the PR merged at `eeead52fb6ecccf94eb73c83cb97c2b92f9b6440`. [PR](https://github.com/Mahmoud-elazaly/Azaly_LMS/pull/15) · [CI](https://github.com/Mahmoud-elazaly/Azaly_LMS/actions/runs/46192493140) |
| Sync and release | `git pull --ff-only origin main`, `git fetch --tags --prune`, and local feature branch deletion passed. The annotated `v1.2.1` tag on origin resolves to the merge commit. GitHub reports a published release. [Release](https://github.com/Mahmoud-elazaly/Azaly_LMS/releases/tag/v1.2.1) |
| Development migration and rebuild | Ran `docker compose -p academy-dev --env-file .env --env-file .env.real-lab.local -f compose.yaml -f infra/compose.dev.yaml -f infra/compose.lab.yaml --profile lab-local run --rm --build migrate` and the corresponding `up -d --build --wait dev`. Both exited 0. PostgreSQL kept the same container and `academy-dev_postgres-data`. The before and after fingerprint matched for courses, drafts, versions, translations, snapshots, authoring events, and enrollment pins. PostgreSQL reports 15 applied migrations. |
| Local smoke | `/api/health` and `/api/ready` returned 200. Both locale home pages and catalogs returned 200 and both footers showed `1.2.1`. Phase 01 was listed and returned 200 in both locales. Phase 02 was absent from the catalog and both detail paths returned 404. Registration returned 404 and guest authoring returned 401. |

## Published syllabus and Docker Mastery

Started from `eeead52fb6ecccf94eb73c83cb97c2b92f9b6440` on `feat/docker-mastery-course-syllabus` after `git pull --ff-only origin main` reported main was current. The local preflight found both legacy phase slugs published at revision 1 and neither had an enrollment. The existing detail query delivered only public catalog metadata and displayed language names as text. The enrollment API already supported the direct player flow.

Added a public titles-only syllabus with an independent non-login definer and same-revision language links. Existing Student enrollment and resume actions use their current authorization path. Increased bounded draft capacity and added native Guided Lab and approved simulation import fields so the full authored course fits one manifest. The actual course archive contains staff assessment material and is stored locally. CI tests a synthetic archive with equivalent counts.

| Command or check | Observed result |
| --- | --- |
| `python3 -B .agents/skills/ui-ux-pro-max/scripts/search.py 'online course' --domain product --rtl` and Next.js stack search | Reused existing course page styles, focus states, theme tokens, and native disclosures. |
| `node scripts/import-course.ts --dry-run` against the canonical authoring ZIP in a network-disabled container | Exited 0 with `{"status":"validated","slug":"docker-mastery","modules":7,"lessons":19,"quizzes":19,"guidedLabs":24,"warnings":[]}`. |
| Offline Chromium Mermaid render | Rendered all 38 localized diagrams in Neutral and Dark for 76 renders. Each had a title and description and produced a standalone SVG. |
| Final `bash infra/verify.sh` | Exited 0. Lint, typecheck, builds, 73 unit tests, 29 Chromium tests, 13 PostgreSQL permission suites and six historical upgrade rehearsals passed. The full-size synthetic course passed import, replay, private-draft exclusion, publication, keyboard disclosure, 24 locale, theme and viewport combinations, and entry to the same pinned lesson in both languages with LTR code. The browser credential audit, Prometheus/Grafana practice stack and lab-worker expiry and reconciliation also passed. |
| Contrast and package parity | The existing default color token pairs used for titles, muted counts, the primary button and focus measured at least 5.85:1 in Light and Dark. The copied snippets, answer files, English questions, lab commands and lab/checkpoint IDs matched both sources. The learner ZIPs contain only lessons, figures and a README. |

The first cumulative gate exited 1 because the new Playwright fixture expected a token in the sign-in response. Switched that fixture to the same isolated PostgreSQL session lookup as the established importer browser test. The sign-in response remains private.

The second run passed the new Docker Mastery scenario. The combined invocation exhausted Better Auth's eight-sign-in limit and stopped the existing learner test at its ninth sign-in. Moved the new scenario to its own Playwright server invocation while retaining both suites and the application rate limit.

**Needs verification** for general learner release includes independent Egyptian Arabic and subject-matter review and target-VM lab execution. No terminal results or benchmarks were generated for the authored labs.

### v1.3.0 release and local deployment

| Check | Observed result |
| --- | --- |
| PR and release | `gh pr merge 16 --auto --merge --delete-branch` armed auto-merge. `gh pr checks 16 --watch --interval 20` exited 0. GitHub reported the merge at `846875e7cdf93bd44de179fe13640773d36aafb6`. Synced `main` and tags with `git pull --ff-only origin main` and `git fetch --tags --prune`, then deleted the local branch. The published `v1.3.0` release's annotated origin tag resolves to the merge commit. [PR](https://github.com/Mahmoud-elazaly/Azaly_LMS/pull/16) · [CI](https://github.com/Mahmoud-elazaly/Azaly_LMS/actions/runs/46198687627) · [Release](https://github.com/Mahmoud-elazaly/Azaly_LMS/releases/tag/v1.3.0) |
| Migration and rebuild | Ran `docker compose -p academy-dev --env-file .env --env-file .env.real-lab.local -f compose.yaml -f infra/compose.dev.yaml -f infra/compose.lab.yaml --profile lab-local run --rm --build migrate` and the corresponding `up -d --build --wait dev`. Both exited 0. PostgreSQL retained the same container and `academy-dev_postgres-data`. Applied migration count is 16. |
| Course promotion | The migration runner validated the read-only archive and called `authoring.import_draft` and `authoring.course_command` in one transaction under the existing authorized development Owner. The canonical course was created and published at revision 1. Both split courses were archived. The existing versions, translations, snapshots, draft content and enrollment fingerprint matched the pre-promotion values. |
| Local smoke | Health and readiness returned 200. Sign-up returned 404. Both catalogs showed one Docker Mastery course with the full outline, and both locale footers showed `1.3.0`. The local Chromium smoke checked 24 viewport and theme combinations and started the real course in Arabic. Continuing in English reused the same enrollment and rendered the first lesson's code in LTR. The temporary verification account was removed. |

The initial promotion runner lacked the importer modules in the migrate image. Retried with the released `src/` mounted read-only. The retry completed and the original pre-deployment database fingerprint matched after promotion and smoke cleanup. Direct `/ar` and `/en` requests each returned HTTP 200 with footer `1.3.0`.

## Syllabus lesson navigation and Docker Mastery Phase 03

Started from `846875e7cdf93bd44de179fe13640773d36aafb6` on `fix/syllabus-lesson-links` after `git pull --ff-only origin main` reported main was current. The published syllabus projected plain lesson titles, so selected text could not open Learn or a staff preview. Migration `0016` adds stable lesson IDs to that same bounded projection. Guests retain the selection through sign-in, Students open or enroll through Learn, and authorized course staff open Studio preview. The LMS keeps its existing role checks, publication boundaries and revision pins.

| Command or check | Observed result |
| --- | --- |
| UI/UX Pro Max course and Next.js navigation searches | Used visible underlined links with the existing palette, focus styles and RTL layout. |
| Offline `node scripts/import-course.ts --dry-run` on the canonical archive | Exited 0 with `{"status":"validated","slug":"docker-mastery","modules":10,"lessons":29,"quizzes":29,"guidedLabs":34,"warnings":[]}`. The original module, quiz, and lab lists remained intact as ordered prefixes. The prior import entries remained byte-identical except the appended manifest. |
| New content checks | Ten Bash blocks matched across locales and passed `bash -n`. Chromium rendered 20 new localized diagrams in Neutral and Dark, for 40 renders. The batch adds 50 assessment items and brings the draft total to 145. |
| `bash infra/verify.sh` | Exited 0 with lint, typecheck, builds, 74 unit tests, 29 Chromium tests, 13 PostgreSQL permission suites and six historical upgrade rehearsals. Chromium exercised lesson selection in Arabic and English, staff preview, enrollment, keyboard activation, existing themes and viewport coverage, and older enrolled revisions. The credential and Real Lab checks passed. |

The local course package and private grading keys stay outside the public repository. **Needs verification** includes independent Egyptian Arabic and technical review and execution of Phase 03 on the target VMs, TLS sandbox registry and multi-platform builder.
