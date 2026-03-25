# Retro Board Internal Pilot Engineering Backlog

Date: 2026-03-06  
Source of truth: `retro-board-requirements.md` section `MVP Reset for Internal One-Team Pilot (2026-03-06)`

## 1) Scope Lock (Pilot MVP)

### In scope
- One-link room creation and join with display name.
- Fixed columns: `Went well`, `Improve`, `Actions`.
- Card create/edit/delete.
- Move cards across columns and reorder within a column.
- Realtime sync for cards/order.
- Presence list (names only).
- Voting: fixed 3 votes per participant.
- Persistence through refresh/disconnect.
- JSON export.
- Responsive desktop/mobile UI.

### Delivery notes
- For the internal pilot, realtime transport may be implemented with Server-Sent Events instead of WebSockets if live sync, reconnect recovery, and presence behavior meet the same acceptance criteria.
- SQLite-backed persistence is acceptable for the pilot build; datastore migration is not in the Sprint 2 or Sprint 3 critical path.

### Out of scope
- Anonymous mode.
- Observer mode.
- Phase controls.
- Moderator token/role model.
- Blocking/moderation tooling.
- CSV export.
- Retention jobs/retention UX for pilot.
- Should/Could features.

## 2) Epics and Tickets

## EPIC A: Foundation

### A-01 App scaffolding and shared types
- Dependencies: none
- Deliverables:
- Frontend (React + TypeScript) and backend (Node + TypeScript) running locally.
- Shared schema/types package for API and websocket payloads.
- Acceptance criteria:
- `frontend` and `backend` start with one command.
- CI runs lint + tests.

### A-02 Data model and migrations
- Dependencies: A-01
- Deliverables:
- Tables: rooms, participants, cards, votes.
- Migration scripts.
- Acceptance criteria:
- Fresh DB migration succeeds.
- Schema supports all in-scope features.

## EPIC B: Room Lifecycle and Join

### B-01 Create room + room link
- Dependencies: A-02
- Deliverables:
- Create-room endpoint returns room ID/link.
- Join-room endpoint validates room existence.
- Acceptance criteria:
- User can create room and share link.

### B-02 Join UI + display name validation
- Dependencies: B-01
- Deliverables:
- Join page with required display name.
- Duplicate name warning (non-blocking).
- Acceptance criteria:
- Join in <=3 steps from link open.
- Invalid room shows actionable error state.

## EPIC C: Core Board

### C-01 Fixed board columns
- Dependencies: B-02
- Deliverables:
- Immutable columns rendered in all rooms.
- Acceptance criteria:
- Labels exactly match requirements.

### C-02 Card CRUD
- Dependencies: C-01
- Deliverables:
- Add/edit/delete cards.
- Delete confirmation.
- Card text validation (max 500 chars).
- Acceptance criteria:
- CRUD works across all columns.
- Client + server validation enforced.

### C-03 Move and reorder cards
- Dependencies: C-02
- Deliverables:
- Move across columns.
- Reorder within column.
- Stable ordering persistence.
- Acceptance criteria:
- Order/location persist after refresh.

## EPIC D: Realtime and Presence

### D-01 Realtime board sync
- Dependencies: A-01, C-03
- Deliverables:
- WebSocket room channel for card and vote events.
- Server-authoritative updates with optimistic UI.
- Acceptance criteria:
- Two active clients see updates without refresh.

### D-02 Presence names list
- Dependencies: D-01, B-02
- Deliverables:
- Show active participant names in room.
- Join/leave updates.
- Acceptance criteria:
- Presence updates propagate in typical <2s conditions.

### D-03 Reconnect + state recovery
- Dependencies: D-01
- Deliverables:
- Reconnect flow and disconnected state UI.
- Acceptance criteria:
- Room state recovers after temporary disconnect.

## EPIC E: Voting, Export, and UX

### E-01 Fixed-limit voting
- Dependencies: C-02, D-01
- Deliverables:
- 3 votes per participant (fixed).
- Add/remove votes up to limit.
- Live vote totals per card.
- Acceptance criteria:
- Server rejects votes above limit.

### E-02 JSON export
- Dependencies: E-01
- Deliverables:
- Export endpoint/button.
- JSON contains cards, votes, ordering, timestamps.
- Acceptance criteria:
- Export download works for active room.

### E-03 Responsive behavior
- Dependencies: C-03
- Deliverables:
- Board usable on desktop and common mobile widths.
- Acceptance criteria:
- Join/add/move/vote/export usable without zoom.

## EPIC F: QA and Release

### F-01 Automated test coverage for pilot scope
- Dependencies: B through E
- Deliverables:
- Integration tests for create/join, card CRUD, move/reorder, realtime sync, voting, export.
- Acceptance criteria:
- Pilot regression suite passes in CI.

### F-02 Pilot hardening and release checklist
- Dependencies: F-01
- Deliverables:
- Bug triage pass.
- Basic observability checks.
- Go/no-go checklist mapped to pilot scope.
- Acceptance criteria:
- No open critical defects.

## 3) Product Alignment Checklist
- Scope includes only pilot in-scope items.
- No out-of-scope features appear in critical path.
- Acceptance criteria exist for every ticket.
- Readability/maintainability standards are preserved:
- shared types,
- tested behavior,
- clear module boundaries,
- incremental PRs.

## 4) Build Readiness
- Ready to build when:
- Product approves this reset backlog.
- Ticket ownership and order are confirmed.
- Sprint plan is updated to this scope.

## 5) Next Phase Backlog (2026-03-10)
Source of truth: `retro-board-requirements.md` section `Next Phase Requirements (2026-03-10)`

### Scope themes
- Reduce chrome and simplify the board layout.
- Replace button-heavy card controls with direct manipulation.
- Preserve collaborative shared-state behavior and persistence as critical path requirements.

## EPIC G: Minimalist Layout Refresh

### G-01 Compact banner and participant footnote
- Dependencies: none
- Deliverables:
- Shorter header/banner layout.
- Participant list moved into compact banner footnote treatment.
- Dedicated presence section removed from board body.
- Acceptance criteria:
- Banner height is materially reduced relative to pilot UI.
- Participant context remains visible without requiring a separate panel.

### G-02 Soft semantic column styling
- Dependencies: G-01
- Deliverables:
- `Went well` pale green styling.
- `Improve` pale red styling.
- `Actions` pale blue styling.
- Acceptance criteria:
- Column tinting is subtle, readable, and consistent with a minimalist visual system.

## EPIC H: Editable Board Structure

### H-01 Inline editable column headings
- Dependencies: G-01
- Deliverables:
- Click-to-edit column title behavior.
- Shared persistence for edited titles.
- Validation rules for title edits.
- Acceptance criteria:
- Title edits are reflected for all active users.
- Edited titles persist after reload.

### H-02 Composer anchored at column bottom
- Dependencies: G-01
- Deliverables:
- Column layout places cards above composer.
- Add-card composer stays visually anchored at bottom.
- Acceptance criteria:
- Adding cards does not move the composer above existing cards.

## EPIC I: Direct Manipulation Cards

### I-01 Inline card editing and subtle delete affordance
- Dependencies: G-01
- Deliverables:
- Click-to-edit card text.
- Top-right `x` delete affordance.
- Remove author attribution from card face.
- Compact vote controls on card footer.
- Acceptance criteria:
- Cards no longer show explicit author label or large action buttons.
- Delete and edit remain discoverable and keyboard accessible.

### I-02 Drag-and-drop reorder across and within columns
- Dependencies: H-02
- Deliverables:
- Drag-and-drop reorder within a column.
- Drag-and-drop moves across columns.
- Drop-position highlight at top, between cards, and bottom.
- Acceptance criteria:
- Order/location updates are shared and persisted.
- Users can move cards without dedicated directional buttons.

### I-03 Merge-on-drop behavior
- Dependencies: I-02
- Deliverables:
- Drop-on-card merge interaction.
- Merged text format with ASCII `---` separator.
- Persistence and shared propagation of merge result.
- Acceptance criteria:
- Merge leaves one surviving card.
- Resulting text preserves both card bodies in expected order.
- Vote handling matches approved PM decision.

## EPIC J: Collaboration and Persistence Hardening

### J-01 Shared realtime coverage for all new mutations
- Dependencies: H-01, I-02, I-03
- Deliverables:
- Realtime propagation for inline edits, title edits, drag moves, merges, deletes, and votes.
- Acceptance criteria:
- Two active clients converge on same board state after each supported mutation.

### J-02 Persist renamed columns and merged state
- Dependencies: H-01, I-03
- Deliverables:
- Schema and persistence updates for editable column titles and merge outcomes.
- Acceptance criteria:
- Reloading the room restores custom titles, ordering, votes, and merged card content.

## EPIC K: QA and Release Readiness

### K-01 Automated regression expansion
- Dependencies: G through J
- Deliverables:
- Tests for inline edit, drag/drop reorder, merge behavior, column title persistence, and collaborative propagation.
- Acceptance criteria:
- Regression suite covers all next-phase critical flows.

### K-02 Exploratory QA script for collaborative board UX
- Dependencies: K-01
- Deliverables:
- Manual test checklist for multi-tab/multi-user interaction quality.
- Acceptance criteria:
- QA can validate collaboration, persistence, and interaction polish before release signoff.

