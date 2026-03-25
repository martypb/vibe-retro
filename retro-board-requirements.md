# Retro Board Requirements (v1)

## 1) Product Vision
Build a lightweight, web-based retrospective board that any team can start using in under one minute with no account setup. The product enables fast, inclusive reflection across three core areas: what went well, what to improve, and next actions/experiments. v1 prioritizes clarity, real-time collaboration, and low operational complexity over feature breadth.

## 2) Non-Goals (Out of Scope for v1)
- Enterprise SSO, user accounts, or organization management.
- Complex project/workspace hierarchies.
- Rich text editing, attachments, reactions, or comments on cards.
- Deep analytics dashboards or historical trend reporting.
- Native mobile apps.
- Full facilitation playbook automation (advanced ceremonies/templates).
- Fine-grained RBAC and audit logs beyond basic moderation events.

## 3) Personas / User Stories
- Facilitator (Moderator): “I can create/share a retro room quickly, guide the session phases, and keep the board focused.”
- Team Member (Participant): “I can join with just my name, add/edit/move/vote on cards easily, and see updates live.”
- Observer (Optional role): “I can view progress in real time without disrupting active contributors.”

## 4) Prioritized Requirements (MoSCoW)

### Must (highest to lowest priority)
1. **One-link room creation and join (no login required).**  
   Acceptance criteria:
- Given a new room is created, when the creator copies the URL, then another user can open that link and reach the join screen.
- Given a join screen, when a user enters a valid display name, then they enter the board in under 3 steps.
   Rationale: Removes friction and is core to first-time usability.

2. **Name-based identity at join with optional team-level anonymous mode toggle.**  
   Acceptance criteria:
- Given join, when user enters a name, then that name is shown in presence and attribution unless anonymous mode is enabled.
- Given anonymous mode ON, then card attribution is hidden from non-moderators.
   Rationale: Balances accountability with psychological safety.

3. **Three fixed columns: Went well, Improve, Actions.**  
   Acceptance criteria:
- Given any room, then all three columns are always visible and labeled exactly.
- Users cannot delete or rename these columns in v1.
   Rationale: Keeps the retro model simple and predictable.

4. **Card CRUD (create, edit, delete) in each column.**  
   Acceptance criteria:
- Users can create a card in any column with text content.
- Users can edit existing card text and save changes.
- Users can delete a card with confirmation.
   Rationale: Core content workflow for the ceremony.

5. **Move cards between columns and reorder within a column.**  
   Acceptance criteria:
- Users can move a card from one column to another.
- Users can change order of cards within a column.
- All participants see the final card location/order in real time.
   Rationale: Supports synthesis and action shaping during discussion.

6. **Real-time board sync for all active participants.**  
   Acceptance criteria:
- Given two or more users in the same room, any card/vote/state change appears for others without manual refresh.
- Updates converge to the same board state for all users.
   Rationale: Real-time collaboration is the product’s core promise.

7. **Lightweight voting with configurable vote count per participant.**  
   Acceptance criteria:
- Moderator can set vote limit (e.g., 3, 5, 10).
- Users can allocate/remove votes up to their limit.
- Vote totals update live on cards.
   Rationale: Helps teams prioritize quickly without extra tooling.

8. **Presence indicators (who is in the room).**  
   Acceptance criteria:
- Active participants are listed by display name (or anonymous participant count in anonymous mode).
- Join/leave state updates within a few seconds.
   Rationale: Builds shared session awareness and trust.

9. **Clear phase flow with minimal controls (Collect, Vote, Discuss/Actions).**  
   Acceptance criteria:
- Moderator can set current phase from a small control set.
- Current phase is visible to all users.
- Voting can be locked/unlocked by moderator.
   Rationale: Prevents ceremony drift while staying lightweight.

10. **Basic moderator controls: clear board, lock voting, export.**  
   Acceptance criteria:
- Moderator can clear all cards with explicit confirmation.
- Moderator can lock/unlock voting globally.
- Moderator can export board content and votes to a simple file format (e.g., CSV/JSON).
   Rationale: Needed for practical facilitation and post-retro follow-up.

11. **Simple visual design with minimal chrome and strong readability.**  
   Acceptance criteria:
- UI uses restrained color palette, clear spacing, and readable typography.
- No non-essential panels or dense navigation in v1.

12. **Responsive layout for desktop and mobile web.**  
   Acceptance criteria:
- On small screens, columns remain usable via vertical stacking or horizontal scroll.
- Core actions (join, add card, vote, move) remain accessible without zoom.

13. **Session persistence with minimal retention defaults.**  
   Acceptance criteria:
- Room state persists through page refresh/disconnect.
- Data retention policy is enforced automatically (see Data + Privacy).

14. **Basic abuse controls for open links.**  
   Acceptance criteria:
- Rate limiting is applied to card creation and joins.
- Profanity/spam reporting or hide mechanism exists for moderators.

### Should (highest to lowest priority)
1. **Optional timer per phase (minimal UI).**  
   Acceptance criteria:
- Moderator can start/pause/reset a countdown visible to all.
- Timer expiration triggers a visible non-blocking cue.

2. **Duplicate card shortcut.**  
   Acceptance criteria:
- Users can duplicate a selected card into same column.

3. **Undo last destructive action (clear/delete) by moderator.**  
   Acceptance criteria:
- Moderator can restore last deleted card or board clear within a limited window.

4. **Session join guardrails.**  
   Acceptance criteria:
- Duplicate name warning appears before join.
- Invalid/expired room link shows recovery guidance.

5. **Simple board template presets (still fixed 3 columns).**  
   Acceptance criteria:
- Moderator can start from a default prompt set per column.

### Could (highest to lowest priority)
1. **Read-only observer link mode.**
2. **Emoji reactions on cards (non-blocking).**
3. **Basic grouping/merge of similar cards by moderator.**
4. **Theme options (light/darker neutral variants).**

Acceptance criteria for all Could items:
- Feature must not add required steps to join/add/vote flows.
- Feature can be disabled without breaking core retro mechanics.

### Won’t (v1)
1. **User accounts, password reset, profile management.**
2. **Cross-room analytics and admin dashboards.**
3. **File uploads, screenshots, embedded media.**
4. **External integrations (Jira/Slack/Teams) in core flow.**
5. **AI summarization/action generation.**

## 5) Information Architecture + Key Screens/States
- Landing/Create Room
- Join Room (enter name, optional anonymous mode status shown)
- Board View
- Board state: Collect phase
- Board state: Vote phase
- Board state: Discuss/Actions phase
- Moderator controls panel (minimal, collapsible)
- Export state (format selection + confirmation)
- Empty states (no cards yet)
- Error states (invalid link, reconnecting, disconnected)

## 6) Real-Time Collaboration Requirements
- Identity:
- Name entry is required to join; no account required.
- Team-level anonymous mode masks authorship for participants.
- Presence:
- Show active participants and connection status (online/reconnecting).
- Presence updates should propagate quickly and reliably.
- Attribution:
- Card metadata includes creator and last editor (subject to anonymous mode display rules).
- Concurrency expectations:
- Multiple users may add/edit/move/vote simultaneously.
- For same-card simultaneous edits, use deterministic conflict handling (e.g., last-write-wins) and show non-blocking “updated by someone else” notice.
- For moves/reorders, final canonical order must converge for all clients.
- Latency targets (rough):
- P50 interaction update propagation: <300 ms in-region.
- P95 interaction update propagation: <1000 ms.
- Presence updates: typically <2 seconds.

## 7) Accessibility + Usability Requirements
- Keyboard accessible for all core actions (join, create/edit/delete card, move card, vote, phase control).
- Visible focus states and logical tab order.
- Color contrast meets WCAG AA for text and interactive controls.
- Do not rely on color alone to encode meaning (labels/icons required).
- Screen-reader friendly labels for columns, cards, vote controls, and moderator actions.
- Responsive behavior supports common mobile widths without blocking core workflow.
- First-time use guidance: short inline hints only, no tutorial gate.

## 8) Data + Privacy Requirements
- Stored data (minimum): room ID, participant display names, board cards, card metadata (timestamps, attribution), vote allocations, phase state, moderation actions.
- Storage location: server-side datastore managed by app backend; no third-party sharing by default.
- Retention (minimal default): auto-delete room data 30 days after last activity (configurable by deployer).
- No account required for v1; users join by link + name only.
- Anonymous mode affects participant-visible attribution, not internal moderation metadata.
- Export data is user-initiated and includes only room content/metadata needed for follow-up.

## 9) Moderation / Safety Requirements
- Room creator is moderator by default.
- Moderator can remove/hide inappropriate cards.
- Moderator can temporarily block a disruptive participant name/session.
- Confirmation prompts for destructive actions (clear board, mass delete).
- Basic rate limiting/cooldowns on join, card creation, and vote spam.
- Lightweight incident trace: timestamped moderation events for current room lifecycle.

## 10) Technical Constraints & Architecture Guidelines (No Code)
- Design constraints:
- Favor boring, well-understood web stack and minimal dependencies.
- Keep architecture small: one deployable app + managed datastore preferred.
- Optimize for maintainability and operability over feature richness.
- Stack option A (full-stack TypeScript):
- Frontend: React + Vite (or Next.js with minimal SSR usage).
- Backend: Node.js/TypeScript with WebSocket support.
- Data: Postgres (managed) for durable room state.
- Realtime transport: WebSocket with fallback strategy as needed.
- Stack option B (minimal JS + backend framework):
- Frontend: Server-rendered templates + progressive enhancement (HTMX/Alpine or vanilla JS).
- Backend: Go (Fiber/Echo) or Python (FastAPI) with WebSocket endpoints.
- Data: SQLite for single-instance simplicity or managed Postgres for multi-instance.
- Security basics:
- Auth model: possession of room link + entered display name; no user accounts in v1.
- Room links should be unguessable (high-entropy IDs).
- Optional moderator secret/token derived at room creation and stored client-side for privileged actions.
- Enforce input validation, output encoding, CSRF protections where relevant, and origin checks on realtime channels.
- Abuse prevention: IP/session rate limiting, payload size limits, and basic spam throttling.
- Deployment expectations:
- Simple hosting on one platform (e.g., Fly.io/Render/Railway/Vercel + managed DB).
- Zero-downtime deploy preferred but not mandatory for v1.
- Basic observability: error logging, request metrics, realtime connection counts.

## 11) MVP Scope Definition
- MVP includes:
- One-link room create/join with name entry
- Three fixed columns (Went well / Improve / Actions)
- Card create/edit/delete/move/reorder
- Real-time sync + participant presence
- Voting with configurable vote limit
- Anonymous mode toggle (team-level)
- Minimal phase control + lock/unlock voting
- Basic moderator actions (clear board, export)
- Accessibility baseline (keyboard + contrast + responsive)
- Minimal retention with auto-expiry

- MVP excludes:
- Accounts/SSO and org administration
- Advanced facilitation templates/workflows
- Third-party integrations
- Rich media/comments/threading
- Deep analytics/reporting
- Native apps

## 12) Success Metrics for v1
- Adoption:
- Time to first contribution: median <60 seconds from opening shared link.
- Room activation rate: >=70% of created rooms receive >=2 participants and >=1 card.
- Completion rate: >=60% of active rooms progress through voting and at least one action card.
- Usability:
- Task success: >=90% of first-time users can join and add one card without help.
- Reliability: realtime event delivery success >=99.5% (non-fatal retries allowed).
- Performance: board interaction p95 UI response <200 ms for local actions.
- Satisfaction (lightweight pulse): >=4/5 average “ease of use” from post-session single-question prompt.

## 13) PM Clarifications (2026-03-06)
- These decisions refine v1 scope and resolve implementation ambiguities raised during engineering review.
- Stack choice for v1 is finalized to Option A: React + TypeScript frontend, Node.js/TypeScript backend, WebSocket realtime transport, managed Postgres.
- Anonymous mode default for new rooms is OFF. Deployer-level configuration may override this default.
- Observer access remains out of MVP scope; read-only observer links stay in Could/post-v1 unless schedule slack appears after Must items are complete.
- Moderator identity continuity for v1 is via moderator token/link reuse only (usable across refresh/device if retained). No dedicated handoff/recovery UX is required in v1.
- Phase behavior: when moving out of `Vote` to any other phase, voting auto-locks by default. Moderator can manually unlock if needed.
- Export scope for v1 includes cards, votes, phase state, timestamps, and participant display names/IDs needed for follow-up. Presence snapshots are excluded. Moderation events are excluded from default export.
- Card content limit for v1 is 500 characters per card; trim/validate server-side and enforce in UI.
- Retention policy visibility: include a lightweight in-product notice that room data auto-expires after 30 days of inactivity (or deployer-configured value).
- Temporary block behavior is applied by session identifier, with optional display-name co-block. IP-based heuristics are allowed backend-side but are not required for initial v1 launch.

## 14) MVP Reset for Internal One-Team Pilot (2026-03-06)
- This section supersedes previous MoSCoW prioritization and PM clarifications for the first implementation target.
- Product goal is reduced to the smallest useful retro board for one internal team.

### In Scope (Pilot MVP)
1. One-link room creation and join (no account required).
2. Name entry at join (simple display name only).
3. Fixed three columns: `Went well`, `Improve`, `Actions`.
4. Card create, edit, delete.
5. Move cards between columns and reorder within a column.
6. Realtime sync for cards and ordering across active participants.
7. Basic presence list (names only).
8. Simple vote flow:
- 3 votes per participant fixed for MVP.
- Users can add/remove votes up to limit.
- Live card vote totals.
9. Persistence across refresh/disconnect for active room.
10. Minimal export as JSON (cards, votes, column/order, timestamps).
11. Responsive web UI for desktop and mobile.

### Out of Scope (Pilot MVP)
- Anonymous mode.
- Observer mode.
- Phase controls (`Collect`, `Vote`, `Discuss/Actions`).
- Moderator roles/tokens, participant blocking, and content moderation tools.
- CSV export.
- Optional timers, templates, undo, and other Should/Could items.
- Advanced abuse controls beyond basic backend validation/rate limit.
- Retention policy UX and auto-expiry jobs for pilot phase.

### Pilot Constraints
- Internal use by a single team only.
- Assume trusted participants on company network/access controls.
- Prioritize readability, maintainability, and speed to useful pilot over extensibility.

## 15) Next Phase Requirements (2026-03-10)
- This section supersedes the pilot MVP layout and interaction requirements for the next phase of work while preserving the pilot goal of a lightweight collaborative retro board.
- Shared collaboration and stored board state remain required and are reaffirmed here as core product requirements.

### Product goals
- Reduce visual chrome and make the board feel more lightweight and direct.
- Preserve true multi-user collaboration: the same room URL must show the same board state to all participants in near real time.
- Preserve board persistence so a team can return to the same room later and continue from prior state.

### UX and layout requirements
1. **Shorter banner/header.**
- The room heading area must use materially less vertical space than the pilot version.
- It should keep only the highest-value context visible by default: room identity, vote summary, export access, and lightweight participant footnote.

2. **Participants move into a banner footnote.**
- Remove the dedicated `Presence` section and separate participant summary cards from the board body.
- Show participant names as a compact footnote-style line inside the banner.
- Presence state should still be available to users in that compact banner treatment.

3. **Editable column headings.**
- Column titles must become inline-editable when a user clicks the heading text.
- Edited titles are shared room state and persist for future visits.
- Default semantic meaning remains the same as the three original retro buckets even if labels change.

4. **Composer stays at the bottom of each column.**
- New and existing cards must render above the textarea/card composer.
- The add-card input should remain visually anchored at the bottom of the column.

5. **Minimalist card presentation.**
- Cards should not display the author name on the card surface.
- Delete becomes a subtle `x` affordance in the top-right corner.
- Text editing becomes inline by clicking the card text itself.
- Voting controls become compact `+` and `-` controls at the lower-left of the card.
- The `-` control is only enabled when the current participant has votes on that card.

6. **Drag-and-drop movement and merge behavior.**
- Replace explicit move buttons with drag-and-drop interactions.
- While dragging, the UI must highlight valid drop positions between cards, at the top of a column, and at the bottom of a column.
- Horizontal movement should be achieved through drag-and-drop rather than separate left/right controls.
- If a card is dropped directly on top of another card, the two cards merge into a single resulting card.
- Merge behavior appends the dragged card text below the target card text separated by an ASCII `---` line.
- The merge operation results in one surviving card and one removed card.

7. **Collaborative multi-user board remains required.**
- Room links must remain shareable.
- Users visiting the same room URL must see the same current board state and ongoing edits collaboratively.
- Card edits, moves, merges, votes, column title edits, and deletes must propagate to all active participants.

8. **Stored board state remains required.**
- Board state must remain persisted so the same room can be revisited later.
- Persistence includes cards, ordering, merged-card results, votes, and edited column titles.

9. **Minimalist visual direction with soft semantic column tinting.**
- Overall visual design should become more minimalist and less button-heavy.
- The three columns should use soft background tints:
- `Went well`: pale green.
- `Improve`: pale red.
- `Actions`: pale blue.

### Open product decisions to resolve during planning
- Merge semantics for votes: when cards merge, decide whether votes from the removed card transfer to the surviving card or are discarded.
- Editable column title constraints: decide max length, empty-state handling, and whether labels may duplicate.
- Banner participant footnote: decide whether it shows active users only or all joined users with active-state indication.
- Inline editing conflict handling: define how concurrent edits behave when multiple users edit the same card text or same column title.

### Acceptance themes for the next phase
- The board feels visually lighter without reducing discoverability of core actions.
- Drag-and-drop reorder and merge interactions are understandable without written instructions.
- Multi-user collaboration remains reliable under concurrent edits.
- Persisted room state accurately reflects merges, renamed columns, and vote allocations after reload.

