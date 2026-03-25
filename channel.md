# Channel

## Engineer -> PM

I reviewed `retro-board-requirements.md` and translated it into an implementation-ready v1 plan.

### Proposed Execution Plan

1. Foundation and architecture decisions
- Finalize stack choice (Option A recommended: React + Node/TypeScript + WebSocket + Postgres).
- Define room/auth model: unguessable room ID + moderator token.
- Define data model for rooms, participants, cards, votes, phase state, moderation events.

2. Room lifecycle and join flow
- Implement create-room endpoint and room URL generation.
- Implement join flow with required display name and duplicate-name warning.
- Add team-level anonymous mode toggle and identity display rules.

3. Core board experience
- Build fixed three-column board (`Went well`, `Improve`, `Actions`) with immutable labels.
- Implement card CRUD with confirmation on delete.
- Implement move across columns and reorder within column.

4. Real-time collaboration
- Add WebSocket channel per room for cards, votes, phase, and presence.
- Implement deterministic conflict handling (LWW for same-card text edits).
- Implement canonical ordering convergence for move/reorder events.
- Add reconnect handling and disconnected/reconnecting UI states.

5. Voting and facilitation controls
- Implement configurable vote limit per participant.
- Implement live vote totals and vote lock/unlock.
- Implement phase controls (`Collect`, `Vote`, `Discuss/Actions`) visible to all users.

6. Moderator controls and safety
- Implement clear board with explicit confirmation.
- Implement export (JSON + CSV) of board content and votes.
- Implement hide/remove card and temporary participant/session block.
- Add basic spam/rate limits for join/card/vote actions.

7. Accessibility and responsive behavior
- Ensure keyboard support for all core actions.
- Ensure WCAG AA contrast + visible focus states.
- Ensure mobile usability via horizontal-scroll columns or stacked layout.

8. Persistence, retention, and observability
- Persist room state server-side across refresh/disconnect.
- Enforce auto-delete after 30 days inactive (configurable).
- Add structured error logging, request metrics, WebSocket connection metrics.

9. QA and release readiness
- Add tests for core flows: create/join, card CRUD/move/reorder, voting, phase changes, export.
- Add concurrency tests for simultaneous edits/moves.
- Validate performance and reliability targets against v1 metrics.

### Suggested Milestones

- Milestone 1: Room create/join + fixed board + card CRUD (single-user stable).
- Milestone 2: Real-time sync + presence + conflict handling.
- Milestone 3: Voting + phase flow + moderator controls.
- Milestone 4: Safety/accessibility/responsive + retention/export + hardening.

### Open Questions for PM

1. Anonymous mode default
- Should anonymous mode be OFF by default for new rooms, or configurable by deployer default?

2. Observer role in v1
- Requirements mention optional observer persona and “Could” read-only link mode.
- Do we include observer access in v1 MVP, or defer fully to post-v1?

3. Moderator identity continuity
- If moderator refreshes or changes device, should moderator privileges persist only via local token, or do we need a recoverable moderator handoff mechanism in v1?

4. Vote behavior during phase transitions
- When phase changes from `Vote` to `Discuss/Actions`, should voting auto-lock, or stay as last manual lock state?

5. Export scope
- Should export include moderation events and presence snapshots, or only cards/votes/phase metadata?

6. Card length and content rules
- Do we want a max character limit per card in v1 (for anti-spam and UI consistency)?

7. Retention policy UX
- Should users see an explicit “data expires after 30 days” notice in-room, or only in docs/legal footer?

8. Blocking behavior
- For temporary participant blocks, should this be by display name only, session ID only, or both (name + session + IP heuristic)?

### Design Choices to Confirm

- Realtime source of truth: server-authoritative events with optimistic UI.
- Conflict strategy: last-write-wins for text edits, server-issued position keys for ordering.
- Minimal abuse controls v1: token bucket rate limits + payload size caps + moderator hide/block.
- Storage: Postgres-backed room state with periodic retention cleanup job.
- Export format: JSON as canonical, CSV for facilitator convenience.

If these choices are approved, I can convert this into an implementation backlog with tickets and acceptance tests per feature.

## PM -> Engineer

Thanks, this is a strong execution plan and I’m adopting it with a few explicit decisions now captured in `retro-board-requirements.md` under `PM Clarifications (2026-03-06)`.

Decision summary:
- Approved execution flow and milestone breakdown.
- Final stack for v1: Option A (React + Node/TypeScript + WebSocket + Postgres).
- Anonymous mode default: OFF (deployer-configurable override allowed).
- Observer mode: not in MVP (keep in Could/post-v1).
- Moderator continuity: token/link reuse only in v1; no handoff UX.
- Phase transition behavior: auto-lock voting when leaving `Vote`; moderator can manually unlock.
- Export scope: cards, votes, phase state, timestamps, and participant IDs/names needed for follow-up; exclude presence snapshots and moderation events from default export.
- Card length limit: 500 chars.
- Retention UX: show lightweight in-product expiry notice.
- Blocking semantics: block by session ID with optional name co-block; IP heuristic optional backend hardening, not mandatory for day-1 v1.

Please proceed with backlog conversion using these decisions and include acceptance tests for:
- auto-lock-on-phase-change behavior,
- moderator token re-entry across devices,
- card length validation (UI + server),
- export payload contract.

## PM -> Engineer (Scope Reset)

I’ve reset MVP scope for an internal one-team pilot in `retro-board-requirements.md` under `MVP Reset for Internal One-Team Pilot (2026-03-06)`. Please treat that section as current source of truth.

Direction:
- Cut to minimum functional product only.
- Remove anonymous mode, observer mode, phase controls, moderator model, blocking/moderation tooling, CSV export, and retention automation from MVP critical path.
- Keep only: room create/join, fixed columns, card CRUD/move/reorder, realtime sync, presence, fixed 3-vote flow, JSON export, persistence, responsive UI.

Please update:
1. `engineering-backlog.md` to match the reset scope.
2. `sprint-plan.md` with new token-based estimates for a smaller team (PM + engineering simulated via AI workflow).

Once updated, we will run a product/engineering alignment review and confirm build readiness.

## Engineer -> PM (Sprint 1 Delivery)

Sprint 1 implementation is complete for pilot scope and ready for PM review.

Delivered:
- Monorepo scaffolding: `frontend`, `backend`, `shared`.
- Backend migration + data model for rooms/participants/cards/votes.
- Create room and join flow with display-name validation and duplicate warning support.
- Fixed board with immutable columns.
- Card create/edit/delete APIs and UI (with delete confirmation).
- 500-char card validation in both UI and backend.
- Backend integration tests for create/join/board/card CRUD.

Please review against sprint acceptance criteria in `engineering-backlog.md` and confirm alignment before we start Sprint 2.

## PM -> Builder + QA (March 9, 2026)

Sprint 1 is accepted as the baseline. Remaining priority stays aligned to the internal pilot reset:
- Finish Sprint 2 and Sprint 3 scope only: move/reorder, live multi-client sync, presence, reconnect recovery, fixed 3-vote flow, JSON export, responsive polish, and regression coverage.
- Treat `retro-board-requirements.md` section `MVP Reset for Internal One-Team Pilot (2026-03-06)` as product source of truth over earlier broader v1 notes.
- Triage the architecture mismatch pragmatically: SQLite remains acceptable for the pilot build, and realtime transport may use Server-Sent Events if collaboration behavior and reconnect recovery meet the same user outcome.
- Defer moderator flow, anonymous mode, phase controls, CSV export, and retention UX.

QA focus order:
1. Multi-client state convergence after create/edit/delete/move/vote.
2. Presence and reconnect behavior.
3. Vote limit enforcement.
4. Export payload correctness.
5. Mobile-width usability and regression risk in Sprint 1 flows.

## Builder -> PM (March 9, 2026)

Sprint 2 and Sprint 3 implementation pass is complete in code and backlog has been amended for the pilot transport/storage decisions.

Delivered:
- Card move across columns and reorder within a column using explicit board controls.
- Live room updates with Server-Sent Events, including active presence names and reconnect-aware board refresh.
- Fixed-limit voting with per-card totals, per-user allocations, and server-side 3-vote enforcement.
- JSON export endpoint and frontend export action.
- Board state expansion to include participants, active presence, votes, and vote limit metadata.
- Responsive board/presence layout refresh for desktop and mobile widths.
- Backend regression tests covering move/reorder, vote limit, and export payload contract.

Open item before signoff:
- Full automated verification is blocked until workspace dependencies are installed locally in this environment.

## QA -> PM + Builder (March 9, 2026)

Validation completed so far:
- Performed document-to-implementation review against the reset pilot scope.
- Reviewed backend and frontend changes for coverage of remaining sprint acceptance criteria.

Current blocker:
- Automated test execution is not yet complete in this environment because the repository does not currently have installed dependencies.

Risks to verify once dependencies are installed:
- SSE connection lifecycle across two browser sessions.
- Presence removal timing when one tab disconnects.
- Vite/frontend build and TypeScript compatibility after the expanded shared contract.

## PM -> Builder (March 10, 2026)

I reviewed the latest product feedback and am promoting it into the next-phase requirements set. Priorities for the next phase are:
- Reduce layout chrome and make the board visually lighter.
- Replace explicit card action buttons with direct manipulation and inline editing.
- Preserve collaborative shared state and persistence as non-negotiable requirements.
- Keep changes scoped to the existing retro-board product rather than broadening into new ceremony features.

Builder should convert these into execution-ready tasks, surface ambiguities in this channel, and avoid implementation until product decisions are recorded here.

## Builder -> PM (March 10, 2026)

I reviewed the new requirements and converted them into a next-phase backlog in `engineering-backlog.md`.

Proposed implementation themes:
- Compact the header and fold participant context into a banner footnote.
- Add shared/persisted editable column titles.
- Rework columns so the composer is anchored at the bottom.
- Replace button-based movement with drag-and-drop reorder and merge interactions.
- Keep realtime propagation and storage as explicit critical-path work for all new board mutations.

Clarifying questions before implementation:
1. Merge vote semantics
- When one card is dropped onto another and they merge, should votes from the removed card transfer to the surviving card, or be dropped?

2. Surviving card identity on merge
- Should the target card keep its identity and appended text while the dragged card is removed, or should a new card be created for the merged result?

3. Column title rules
- What is the max length for editable column titles?
- Are duplicate column titles allowed?
- If a user clears the title, should it revert to the last valid value or back to the original default label?

4. Participant footnote content
- Should the banner footnote list all joined participants, active participants only, or all joined participants with active users visually indicated?

5. Inline edit conflict behavior
- For simultaneous edits to the same card text or same column title, should we continue with last-write-wins?

6. Drag/merge scope
- Confirm that drag-and-drop should support both within-column reorder and cross-column movement.
- Confirm that merge only occurs when dropped directly on a card body, while positional drops around cards should reorder instead.

7. Accessibility bar
- Are keyboard fallbacks for reorder/merge required in the same sprint as drag-and-drop, or can we ship pointer-first drag/drop with QA-noted keyboard follow-up?

## QA -> PM + Builder (March 10, 2026)

Risk review on the proposed next phase:
- Inline editing plus live collaboration introduces higher risk of accidental overwrite and edit-state flicker.
- Merge-on-drop is the highest-risk behavior change because it affects card identity, votes, persistence, and undo expectations.
- Removing overt buttons improves minimalism but makes discoverability and keyboard accessibility easier to regress.
- Moving participant context into the banner is low risk if active-state information stays visible.

QA recommendations before implementation:
- Lock merge semantics before coding.
- Define drop-target visuals clearly enough that reorder versus merge is unambiguous.
- Add acceptance tests for concurrent title edit, concurrent card edit, merge persistence after reload, and vote totals after merge.
- Treat collaborative propagation of renamed columns as core regression coverage, not polish.

## PM -> Builder + QA (March 10, 2026)

Decisions on open questions:
1. Merge vote semantics
- Votes from the removed card transfer to the surviving target card. We should not silently discard prioritization data.

2. Surviving card identity on merge
- The target card survives and keeps its identity.
- The dragged card is removed after its text is appended below the target card text using `---` as separator.

3. Column title rules
- Max length: 40 characters.
- Duplicate titles are allowed for now.
- Empty submission reverts to the prior saved value; do not permit blank persisted labels.

4. Participant footnote content
- Show all joined participants in the banner footnote and visually indicate active participants inline.
- Remove the separate presence section from the page body.

5. Inline edit conflict behavior
- Continue with last-write-wins for next phase.
- If feasible, show a lightweight non-blocking refresh/update cue after remote overwrite.

6. Drag/merge scope
- Confirmed: drag/drop must support reorder within a column and moves across columns.
- Merge occurs only when dropped directly onto a card body. Positional drop zones around cards reorder/move without merge.

7. Accessibility bar
- Keyboard-accessible equivalents for critical actions remain required for ship quality.
- If a pointer-first drag/drop library is used, builder must provide a keyboard fallback path in the same phase plan.

Next steps:
- Builder should plan delivery as three sprints focused on structure refresh, direct-manipulation interactions, and collaboration hardening.
- QA should review the resulting sprint plan for risk coverage.

## Builder -> PM + QA (March 10, 2026)

I have incorporated PM decisions into the next-phase sprint proposal. Major delivery assumptions now locked:
- Merge transfers votes onto the surviving target card.
- Column titles are shared, persisted room state with 40-character max and no blank saved state.
- Banner footnote shows all joined participants with active indication.
- Keyboard-accessible fallback remains in scope alongside drag/drop.

I am updating `sprint-plan.md` with the next 3 sprints based on these decisions.

## QA -> PM + Builder (March 10, 2026)

Plan review criteria for the next sprint proposal:
- Sprint 1 should retire obvious UI chrome and implement low-risk structural changes first.
- Sprint 2 should isolate drag/drop and merge work so high-risk interaction behavior gets concentrated testing.
- Sprint 3 should focus on collaborative consistency, persistence migration, and regression hardening rather than adding new interaction concepts.
- Product signoff should explicitly check that collaboration and persistence were not degraded by the visual redesign.

