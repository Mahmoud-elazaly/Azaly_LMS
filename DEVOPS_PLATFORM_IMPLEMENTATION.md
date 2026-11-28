# DevOps platform implementation

## References and baseline

The product specification is `Azaly_DevOps_Platform_Architecture_v1.1.md`. Its companion `Azaly_DevOps_Platform_Mockup.html` demonstrates the landing, learner, Studio, Workbench, and lab workflows. Both source files remain available offline. The prototype's controls and sample values illustrate interactions. Implementation uses the application's routes, content, and services.

Discovery started from `3f530c4`, following the Azaly LMS `v1.1.0` release. The platform specification's phases 0–7 form a new roadmap. [Existing release roadmap](ROADMAP.md)

## Repository map and decisions

| Area | Existing contract | Platform work |
| --- | --- | --- |
| Entry and learning | `app/[locale]/courses` and `app/[locale]/learning` use `src/db/public-catalog.ts` and `src/features/learning`. Course translations share IDs. Enrollments pin immutable snapshots. | Use published translations and existing learner progress. A future public outline or landing profile must project approved fields from the latest visible revision. |
| Studio and content | `/builder` uses `/api/authoring`, a scoped database command, optimistic draft version checks, and immutable publication. Titles and blocks share IDs across locales. | Focus the editor on one lesson, preserve existing CRUD and links to authoring tools, and share block rendering with the player. |
| Packages | `scripts/import-course.ts` and `src/features/importer` validate Markdown and ZIP on the server. The importer applies content to private drafts. | Extend the native contract with versioning and an actionable diff. Review compatibility with legacy HTML as a separate trust decision. |
| Assessments and analytics | `src/features/assessment`, `learning`, `guided`, and `mastery` own answer validation, evidence, progress, and concept outcomes. | Preserve server grading, activity identity, and enrollment revisions. Add practice engine state and formal assessment changes through distinct checked use cases. |
| Identity | Better Auth and `src/features/identity` implement invitation-only accounts and the Owner, Admin, Instructor, and Student policy. | Reuse the existing role policy. Review new approval and release roles before changing permissions. |
| Labs | `src/features/real-lab`, `app/api/real-lab`, and `infra/real-lab` implement allowlisted lab templates, scoped sessions, cleanup, and trusted checks. | Keep the controller outside the LMS web process. Review capacity and the isolation model before expanding execution capabilities. |
| Verification | `bash infra/verify.sh` runs existing cumulative application, browser, database permission, and upgrade checks. | Extend current tests for the changed workflows. Record measured results and open checks in PLANS.md. |

[Current architecture](ARCHITECTURE.md) · [Data model](DATA_MODEL.md) · [Security threat model](SECURITY_THREAT_MODEL.md) · [Lab architecture](LAB_ARCHITECTURE.md)

## Migration and rollout

Keep the modular Next.js application and the existing PostgreSQL database. Start with a reversible UI change on existing contracts. Preserve course, lesson, activity, and enrollment IDs and all published snapshots. Course rendering must pass through the same trusted components for learner delivery and private preview.

For a future data change, use an additive migration and a disposable copy of representative data. Rehearse restore and test that older snapshots can still load before rollout. The first content migration target is one existing Prometheus/Grafana module, followed by a Docker lesson. Import privately, compare stable IDs and both locale variants, verify resume and attempts, and review the exit criteria before publication. Egyptian Arabic instructional review applies to new and revised course content.

Main risks are draft or answer-key disclosure through new projections, learner progress splitting across locale or revision, untrusted package execution, and lab privilege escalation. Preserve the separate data and lab roles and the isolated execution plane. Use typed native blocks and deterministic engines for the first slice. Define provider, capacity, retention, performance budgets, and recovery targets before the corresponding rollout gates.

## First content slice

Version `1.2.0` implements the requested Docker port-publishing slice. An author adds the practice block to the selected lesson and opens shared preview. The existing draft and publish actions deliver it through the pinned learner snapshot. Learners can also open the same activity from Workbench without an enrollment.

The version 1 activity assumes a single HTTP service listening on container port `80/tcp` and a request to the Docker host's loopback address at `127.0.0.1:8080`. Learners compare an unpublished port, a mapping to port `81`, and a mapping to port `80`. Responses are synthetic. Mapping changes require stopping the simulated container. [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/)

The engine allowlists a single versioned marker in a dedicated Markdown block. The player and draft preview use the same renderer. Enrolled learners keep compatible state in the same browser tab across locale changes. Course credit and grading stay on the existing server paths.

## Content contract for the next phase

Maintain logical IDs and immutable snapshots when introducing the broader versioned block registry. Register each new block with a validated data shape, editor, renderer, fallback, and declared activity capabilities. Review the package schema and controlled compatibility boundary before adding executable content. A PromQL activity in the existing **Select and Inspect Time Series** lesson is a follow-on portability check. [Curated source](src/features/curriculum/prometheus-grafana/course.ts)

## Roadmap status

| Product phase | Status |
| --- | --- |
| 0 Discovery | Baseline inventory and migration approach recorded. A synthetic database restore passed. Full environment recovery and data-migration review remain open. |
| 1 Studio and player foundation | Focused editing, a searchable curriculum, shared lesson preview, canonical lesson links, and published landing presentation ship in the slice. |
| 2 Content engine | Versioned block registry, new block families, and large-course verification remain open. |
| 3 Package compatibility | Existing private Markdown and ZIP import remain available. Versioned packages, actionable diffs, and controlled HTML compatibility remain open. |
| 4 Workbench | Docker port publishing ships as the first native scenario. PromQL and additional engines remain open. |
| 5 Assessment and governance | Existing grading and publication apply. Additional review roles and workflow remain open. |
| 6 Real Labs | Current allowlisted pilot remains the baseline. Broader provisioning is gated on isolation, failure recovery, and capacity evidence. |
| 7 Expansion | Additional engines, learning paths, and standards integrations follow the prior gates. |

## Acceptance coverage

| Specification criteria | Foundation coverage and remaining gate |
| --- | --- |
| AC-01, AC-02 | Existing cumulative gate exercises auth, enrollment, authoring, assessment, and Guided Labs. The Studio browser flow now searches, collapses, selects, previews, and saves a lesson. Full editor recovery and review workflows remain open. |
| AC-03–AC-05 | Landing presents the languages of the published revision. Player uses the pinned enrollment's lesson and progress. Reading, Guided Labs, and quizzes have section links. The learner workspace also links to the Workbench. Public syllabus and enrollment-aware landing actions remain open. |
| AC-06 | Learner and draft preview share the current text, code, callout, and Markdown renderer. Mermaid uses the existing strict rendering path. The Docker widget has an allowlisted versioned marker and localized fallback. The broader block schema and performance proof remain open. |
| AC-07–AC-10 | The Docker simulation validates actions and same-tab state, supports reset, and labels outcomes as practice. Versioned package diffs and controlled executable compatibility remain open. |
| AC-11–AC-15 | Existing server grading, enrollment pinning, draft version checks, and allowlisted labs remain the baseline. Platform governance, rollback controls, and broader execution gates remain open. |
| AC-16–AC-20 | Large-course and concurrency benchmarks, migrated content review, expanded operational diagnostics, full environment restore, and independent Egyptian Arabic editorial review remain open. The synthetic database restore is recorded in PLANS.md. |

[Verification evidence](PLANS.md#devops-platform-foundation) · [Maintainer handover](CODEX_HANDOFF.md)
