# Mumu Brick Weapons Project

## Project Vision

Mumu Brick Weapons is a cute premium brick-toy web platform. The long-term goal is to let players upload real brick weapon photos, turn them into collectible weapons, discuss ideas in a forum, battle with MBTI brick characters, and eventually bring real-world brick builds into AR battles.

The site should feel like a polished toy product experience: soft, cute, high quality, easy to use, and fun enough for short-video promotion.

## Current Product

- Chinese website: https://old-nine86.github.io/mumu-weapons/
- English website: https://old-nine86.github.io/mumu-weapons/en/
- Admin console: https://old-nine86.github.io/mumu-weapons/admin.html
- Backend: Supabase project shared by Chinese site, English site, forum, uploads, review workflow, and admin tools.

## Completed Milestones

### Phase 1: Visual Rebuild

- Rebuilt the site from dark sci-fi style into cute premium brick style.
- Added soft toy-stage colors, rounded product-page layout, and brick-themed hero/banner assets.
- Reworked weapon cards and page sections for a more polished toy collection feel.

### Phase 2: Character System

- Preserved 16 MBTI characters.
- Rebuilt character visuals into a unified cute brick-character style.
- Added richer collectible-card information: MBTI identity, personality, stats, skills, quotes, and weapon preference.
- Improved battle personality through character-specific lines and stats.

### Phase 3: Battle System

- Reworked the battlefield presentation.
- Added more readable battle flow, HP behavior, skills, and round logs.
- Made character selection and battle results more fun and easier to understand.

### Phase 4: User Uploads

- Added player weapon upload flow.
- Added local image compression and background-cleaning logic.
- Added automatic weapon type recognition and AI-style stats: brick count, power, defense, crit, complexity, balance, and confidence.
- Increased default upload allowance to 50 per visitor.

### Phase 5: Cloud Backend And Review

- Added Supabase backend.
- Uploaded weapons enter a pending review queue first.
- Approved weapons appear publicly across devices.
- Added admin approval tools.
- Added promotion proof submission and admin review.

### Phase 6: Admin Management

- Added admin page for weapon review.
- Added admin editing for uploaded weapon information.
- Added support for showcase images.
- Added bilingual fields so the same database can power Chinese and English sites.

### Phase 7: Forum

- Added a forum system for suggestions and discussion.
- Forum posts and replies use the same cloud backend. They are public by default right now; account identity and forum pre-review are future moderation upgrades.

### Phase 8: Bilingual Site

- Added English website under `/en/`.
- Chinese and English sites share one Supabase database.
- Admin can manage bilingual weapon fields and locale behavior.

### Phase 9: Promotion Preparation

- Prepared Douyin/Kuaishou zero-budget promotion plan.
- Created QR code and video materials.
- Prepared day-one/day-two short-video scripts and assets.
- Tested publishing workflow for Kuaishou and Douyin.
- Added an in-site promotion task center with seven-day content scripts, copyable captions, and promotion proof submission.
- Connected quiz results, battle results, and weapon showcases to the promotion center with ready-to-post captions and proof templates.

### Phase 10: MBTI World Tree

- Added `人格世界树`, an Obsidian-like relationship map for the 16 MBTI brick characters.
- Added a generated premium brick world-tree background asset under `assets/world-tree/`.
- Added character nodes, relationship lines, faction guidance, relationship highlighting, and character/profile navigation.
- Added Chinese and English comic galleries connected to the same character universe.

### Phase 11: Build Manuals And Sandbox Construction

- Added bilingual build-manual studios for library weapons and uploaded photos.
- Added calibrated local image analysis, distinct color groups, parts lists, build steps, copy/print actions, modal entry points, and deep links.
- Added a secure optional Supabase Edge Function contract for OpenAI vision analysis, with local Canvas analysis retained as an automatic fallback.
- Expanded the standalone sandbox with five selectable build materials, stable touch controls, crafting, world progression, and verified block placement.

### Phase 12: Commercial Configuration Foundation

- Added one shared bilingual configuration file for product, affiliate, and creator-support destinations.
- Enabled outbound actions only when a destination is active, verified, and uses HTTPS.
- Kept unavailable purchases and creator support visibly disabled while preserving useful forum, sharing, and gallery actions.
- Added current-device click counts that store only item IDs and totals, with no identity or profile data.

### Phase 13: Sandbox Core Modules

- Extracted deterministic world generation and tile data from `game.html`.
- Extracted inventory, recipes, building placement, mining, and collision rules into a reusable pure module.
- Added a validated V4 save format with V2/V3 migration and persisted world edits.
- Fixed star-core altar activation so crafting materials are charged once and inventory cannot be driven negative.
- Added focused automated tests for world generation, recipes, placement, mining, save validation, and migration.

### Phase 14: Sandbox Runtime Modules

- Extracted player creation, movement intent, vitals, healing, and terrain effects into `game/player.mjs`.
- Extracted keyboard, pointer, and mobile-control state into `game/input.mjs`.
- Extracted enemy creation, weapon attacks, energy/cooldown rules, damage, rewards, and enemy motion into `game/combat.mjs`.
- Extracted progression steps, current goals, HUD view models, and DOM rendering into `game/ui.mjs`.
- Fixed low-energy blaster attacks so they no longer fall through into unintended melee attacks.
- Prevented duplicate enemy defeat rewards and moved mobile notices away from status and control overlays.
- Expanded the automated sandbox suite from 6 to 12 tests.

## Near-Term Roadmap

The V2 preview family under `preview/` is the current art and interaction track. Do not replace live `index.html`, `en/`, `admin.html`, or `game.html` until the owner explicitly asks to publish those live pages. On 2026-11-29 the owner asked to submit and put online what is actually ready: the playable sandbox phase 1 is committed as `preview/sandbox-phase1.html` only. It does not replace `game.html`. Star Ranger (ENFP) is idle-only in that preview. `preview/v2-admin-extra-rpcs.sql` was reviewed read-only the same day and is still not applied. Vision is not deployed. Commerce URLs remain empty and inactive.

### Next Phase: Multi-channel Finished-Image Processing (2026-11-21 later, unpublished)

- Preview review studio now exposes Auto, Cloud image API, Local Image Workshop (desktop ComfyUI gateway; review-only), and two reserved third-party API slots. Auto uses the first available non-paid channel and never silently spends an unconfirmed paid channel. Built-in GenerateImage remains an offline experiment only, not a production site channel.
- Local workshop stays default-off: no probe unless a loopback/LAN/https allowlisted gateway is configured, and public upload origins cannot reach the desktop. The real ComfyUI/workshop bot session is not connected yet.
- Updated local verification: 90 Node regressions + 20 in-memory PostgreSQL checks; 31 Deno core tests repeated. `liveEnabled` remains false. See `docs/PROCESS_WEAPON.md`.

### Next Phase: Single Finished-Image API (2026-11-21, highest priority, unpublished)

- User superseded the mask-pasteback generation direction: one `process-weapon` endpoint edits the original into a finished pastel cabinet candidate. No generation password; server-issued short-lived per-weapon receipts, atomic daily/attempt caps, retry request-ID/predecessor guards and uncertain-charge lockout.
- The preview studio now automatically processes a valid pending receipt, shows original/result and failure/cost-confirmed retry. `liveEnabled=false`; old anonymous upload has no trusted issuer yet and explicitly does NOT launch paid generation. Issuer helper exists server-side, but ownership verification integration and post-review publication adapter remain gates, not implemented production services.
- Single-call editing may remove the floor more completely but may redraw parts. `fidelityVerified=false`; manual review remains mandatory before public assets/weapon approval. One built-in subscription-only photo experiment produced a better-looking opaque cabinet image, NOT a production API pass.
- New SQL is a separate unapplied draft. No deployment/secrets/DB/commit/push, no live index/admin/game/en changes. 75 Node regressions + 19 in-memory PostgreSQL checks and 17 repeated Deno core tests passed; production model/Storage/concurrency, JPEG EXIF/rotation and true browser visual checks remain unverified. See `docs/PROCESS_WEAPON.md`.

### Previous Direction: Mask + Original RGB (2026-11-17, retained historical implementation)


Release baseline: 2026-11-10 cutout cleanup `52fe69f` and preview polish `f0e31a8` were published. Subsequent browser auto-cutout work is unpublished. The 2026-11-17 AI direction below is also local-only and not deployed.

- Players submit the original photo, name and description; browser cutout remains attribute estimation/fallback, never the final public artwork.
- Historical stage one (superseded as the main generation path on 11/21) was owner-triggered only: server-verified review key, durable bounded attempts, AI segmentation mask + independently generated empty macaron cabinet + deterministic original-photo RGB composite. No character-held main image, frontend provider keys, or anonymous paid generation.
- `preview/v2-ai-review.html` supplies an explicitly offline demo and a default-disabled real adapter. Human original/result comparison, failure reasons, extra-cost-confirmed retry/rework, and image acceptance before separate weapon approval.
- `docs/ai-refinement-setup.sql` is a pending proposal, NOT applied: private raw originals/candidates, read-only public accepted assets, service-only task RPCs, atomic daily/weapon limits. New upload preview fails closed until private-original storage is approved/configured. Photo processing copies still use the legacy public bucket; full pending-photo privacy is not claimed.
- Independent hardening now has 43 Node tests, 29 repeated core tests on local Deno plus 2 loopback HTTP tests, and 10 in-memory PGlite/Postgres SQL/role/RLS tests passing. Source fingerprints, immutable state guards, original/candidate signature refresh, resumable upload receipts, explicit uncertain insert conflicts, bounded anonymous private-original slots and operator-only reconciliation are implemented. Production multi-connection locking, Supabase Storage/platform behavior, Edge limits, exact model/account support, image fidelity and mobile/browser visuals remain staging gates. See `docs/AI_REFINEMENT.md`.
- Owner approval is required before SQL, secrets/model configuration, storage changes, deployment or any paid photo trial. Automatic player queue is phase two, not implemented; it needs server-side identity/quota, signed uploads, durable workers/checkpoints and explicit spend policy.

### Next Phase: V2 Preview Polish (high priority)

Goal: keep refining the approved character-gallery art direction — macaron colors, full-bleed brick photography, real weapon photos, pink-blue gradient cards, and a soft premium toy-cabinet feel — without changing the live site.

- Continue polishing the Chinese homepage, character gallery, and the other preview pages so they stay visually unified.
- World-tree avatar-to-frame alignment and roughly 390px mobile layout are already done in preview; keep them intact while polishing.
- Keep consumer-facing copy in plain Chinese; do not surface table, RPC, or SQL identifiers.

### Next Phase: Admin Preview To Real Data (high priority, database changes need owner approval)

Goal: land the unfinished admin capabilities that now exist as a preview: dashboard totals, forum moderation, upload-quota editing, and moderation history.

- After the owner agrees, apply `preview/v2-admin-extra-rpcs.sql` in the Supabase SQL editor so forum hide/unhide, quota writes, dashboard counts, and history work on real data.
- Keep wiring the preview admin against existing review capabilities for pending weapons, approved weapons, and promotion proofs.
- Do not replace live `admin.html` until the owner asks to publish.
- The legacy AI workbench remains untouched on live `admin.html`; new safe refinement is isolated in `preview/v2-ai-review.html` and is now the priority. Do not publish the legacy browser-key flow as the new cloud workflow.

### Next Phase: Upload And Forum Preview Ready For Cutover (high priority, preview only)

Goal: finish the upload and public forum preview pages in the same art system so they can later replace the live sections.

- Keep iterating `preview/v2-upload.html` and `preview/v2-forum.html`.
- Formal replacement of the live upload and forum UI waits for an explicit publish request.

### Later, when there is spare capacity

#### Cloud Vision Deployment

Goal: activate real vision analysis without exposing provider keys in the public site.

- Deploy `analyze-brick-weapon` as a Supabase Edge Function.
- Store `OPENAI_API_KEY` only in Supabase secrets.
- Verify one Chinese and one English uploaded photo through the live endpoint.
- Monitor latency, cost, incomplete results, and fallback frequency before enabling it for every visitor.

#### Sandbox Rendering Architecture

Goal: finish the remaining Canvas and scene boundaries now that gameplay state and UI logic are modular.

- Split backgrounds, tiles, actors, effects, lighting, and minimap rendering out of `game.html`.
- Introduce a render-state snapshot so drawing code does not mutate gameplay state.
- Add lightweight render smoke tests and keep browser screenshots for desktop/mobile framing.
- Preserve the current desktop/mobile controls and visual framing during the split.

#### Commercial Activation

Goal: activate the prepared commercial slots with destinations that have been reviewed by the project owner.

- Add real product, affiliate, and creator-support URLs to `commerce-config.js`.
- Confirm destination ownership, product relevance, disclosure text, and mobile behavior before marking each record active and verified.
- Review current-device click totals during testing, then decide whether aggregated server-side analytics are worth adding.

#### Moderation And Accounts

Goal: strengthen community ownership and abuse controls as uploads and forum activity grow.

- Add user identity and personal weapon collections.
- Add server-side upload quotas and moderation history.
- Move admin-only mutations behind authenticated server-side checks.

#### Other spare-capacity items

- Port the AI refinement workbench into the V2 admin preview.
- Build English V2 preview pages.
- Publish the V2 pages to the live GitHub Pages site only when asked, after `node scripts/preflight-check.mjs` passes.

## Long-Term Roadmap

### Real AI Recognition

- Deploy and evaluate the prepared vision Edge Function for uploaded weapon photos.
- Generate weapon type, weapon name suggestions, brick count, battle stats, rarity, and description.
- In the admin review flow, use AI to remove backgrounds, generate card backgrounds, and create LEGO-style character handheld showcase images before approval.
- Improve fraud/spam detection.

### AR Brick Battles

- Let users scan real-world brick weapons or figures with a phone camera.
- Use brick count and build complexity as important battle attributes.
- Use AI to estimate real-world weapon stats.
- Eventually support real-time AR battle scenes.

### Account And Anti-Abuse System

- Add user accounts.
- Add stricter IP/account-level quota tracking.
- Add user profile pages and personal weapon collections.
- Add moderation history and abuse controls.
- Move strict upload quota and admin-only actions behind Supabase Edge Functions or another server-side layer.

### Commercialization

- Add brick toy purchase links.
- Add creator support/donation entry.
- Add sponsorship placements that fit the toy style.
- Explore affiliate links for brick toys and compatible building sets.

### Mainland China Growth

- Continue Douyin, Kuaishou, Xiaohongshu, and Bilibili content.
- Use short videos to collect new weapon/character ideas.
- Turn comments and suggestions into site updates.

## Operating Rules

- Keep GitHub Pages static frontend unless a backend feature truly requires server logic.
- Keep Supabase as the shared backend for now.
- Do not expose private keys, database passwords, or admin review keys in public docs.
- Every meaningful phase should update `DEVELOPMENT_LOG.md`.
- Every released change should be committed and pushed to `main`.


## Local Multi-Agent Coordination (docs only, unpublished)

Manual coordination notes and an empty task queue live under `agents/`. The site assistant 「木木的武器库」 is the only dispatcher, result collector, and acceptor. These files are not a scheduler, cross-process lock, or background daemon.

- `agents/README.md`: operating rules, mutex, statuses, and authorization boundaries.
- `agents/task-queue.json`: queue and desktop shared-resource state. Newly created queues start empty.
- `agents/task-template.json`: copyable task fields; do not enqueue unfilled templates as live work.

The local language worker and the local image workshop must be serialized on the owner's desktop by the assistant: language tasks first, no preemption, and the next desktop task starts only after an explicit completed/stopped signal plus confirmed resource release. Unknown, disconnected, or external debugging is not idle. Leases never auto-expire. Image compute release is separate from acceptance. Assistant acceptance is not approval to publish.

Do not change the live site, secrets, or database from these docs alone, and do not start local models or contact the workers just because this directory exists.
