# Retro Board Internal Pilot Sprint Plan

Date: 2026-03-06  
Source backlog: `engineering-backlog.md` (pilot reset version)

## 1) Planning Basis

### Team model
- Single builder workflow: you + AI acting as PM and engineering.
- Goal: fastest path to maintainable, readable, shippable pilot.

### Sprint length and token capacity
- Sprint length: 1 week (5 working days).
- Estimated sustainable throughput: ~90,000 tokens/week.
- Planning cap: 80% of throughput (~72,000 tokens/sprint) to protect quality and refactoring time.
- Token allocation target per sprint:
- 55% implementation,
- 25% tests,
- 10% review/refactor,
- 10% bugfix buffer.

### Definition of shippable increment
- End of each sprint includes:
- running build in staging,
- user-visible value,
- tests for new behavior,
- readable reviewed code.

## 2) Sprint Schedule

### Sprint 1 (Week 1): Usable single-user retro board
- Planned load: ~70,000 tokens
- Tickets:
- A-01 App scaffolding and shared types (~14k)
- A-02 Data model and migrations (~12k)
- B-01 Create room + room link (~9k)
- B-02 Join UI + display name validation (~10k)
- C-01 Fixed board columns (~6k)
- C-02 Card CRUD (~12k)
- F-01 partial tests for create/join/CRUD (~7k)
- Shippable value:
- A user can create a room, join, and manage cards in the 3-column board.
- Quality gates:
- CI green.
- Card validation enforced server and client.

### Sprint 2 (Week 2): Collaborative realtime board
- Planned load: ~72,000 tokens
- Tickets:
- C-03 Move and reorder cards (~10k)
- D-01 Realtime board sync (~16k)
- D-02 Presence names list (~10k)
- D-03 Reconnect + state recovery (~8k)
- E-01 Fixed-limit voting (3 votes) (~12k)
- F-01 partial tests for realtime/move/voting (~16k)
- Shippable value:
- Multiple users collaborate live with presence and voting.
- Quality gates:
- Realtime sync verified between at least two clients.
- Vote limit enforced correctly.

### Sprint 3 (Week 3): Export, responsive polish, release readiness
- Planned load: ~66,000 tokens
- Tickets:
- E-02 JSON export (~10k)
- E-03 Responsive behavior (~12k)
- F-01 finalize regression suite (~16k)
- F-02 Pilot hardening and release checklist (~14k)
- Bugfix/refactor budget (~14k)
- Shippable value:
- Pilot-ready internal product with export and mobile usability.
- Quality gates:
- Full pilot regression suite passes.
- No critical defects.
- Product checklist signoff completed.

## 3) Sequencing Rules
- Always implement backend contract before UI integration for new flows.
- Keep PRs small and merge daily when tests pass.
- Reserve final day of each sprint for stabilization, not new features.

## 4) Product/Engineering Review Points
- End Sprint 1: confirm base workflow (create/join/board/cards) is aligned.
- End Sprint 2: confirm collaboration workflow (realtime/presence/voting) is aligned.
- End Sprint 3: confirm pilot release readiness and approve build.

## 5) Go/No-Go at End of Sprint 3
- Go if:
- All pilot in-scope features accepted.
- Tests pass for core flows.
- Product validates internal team usability.
- No-Go if:
- Realtime sync is unreliable,
- voting or export is broken,
- or critical defects remain unresolved.

## 6) Next Phase Sprint Plan (2026-03-10)
Source backlog: `engineering-backlog.md` section `Next Phase Backlog (2026-03-10)`

### Planning basis for next phase
- Team model remains single-builder plus AI PM/QA workflow.
- Goal shifts from basic pilot completeness to collaborative UX refinement without breaking shared-state reliability.
- Highest-risk interaction changes are sequenced after lower-risk layout/structure changes and before persistence hardening/regression closure.

### Sprint 4 (Week 4): Structural board refresh
- Planned load: ~68,000 tokens
- Tickets:
- DX-01 Dev runner shutdown fix and supervisor hardening (~8k)
- G-01 Compact banner and participant footnote (~12k)
- G-02 Soft semantic column styling (~6k)
- H-01 Inline editable column headings (~16k)
- H-02 Composer anchored at column bottom (~8k)
- I-01 partial: inline card editing, subtle delete affordance, hide author label, compact vote controls (~14k)
- K-01 partial tests for banner, inline edit, column title persistence, and dev-runner shutdown behavior (~8k)
- Shippable value:
- The board looks materially lighter, column titles can be edited, participant context is moved into the banner, card editing/deletion is less button-heavy, and local dev startup/shutdown is reliable.
- Quality gates:
- No separate presence section remains in the page body.
- Column title edits sync across clients and persist after reload.
- Composer remains at bottom of each column with cards above it.
- `npm run dev` starts and stops cleanly without surfacing a false failure on intentional Ctrl+C.


### Sprint 4 execution plan
1. Stabilize local developer workflow first.
- Implement `DX-01` before broader UI changes.
- Replace the current root dev-process orchestration with a supervisor that avoids shell wrapping, forwards shutdown once, treats Ctrl+C as intentional success, and force-kills only after timeout.
- Verify repeatable start/stop cycles before starting UI work so the sprint does not absorb avoidable watcher/process noise.

2. Land low-risk layout changes next.
- Shorten the banner, move participants into a compact footnote treatment, and remove the standalone presence section.
- Apply the pale semantic column tinting while keeping contrast and readability acceptable.
- Rework column layout so cards render above the composer and the composer stays anchored at the bottom.

3. Add shared editable structure.
- Implement inline editable column headings with 40-character max, non-empty saved state, and shared persistence.
- Ensure heading edits propagate to connected clients and survive reload.
- Keep last-write-wins semantics consistent with the current collaboration model.

4. Simplify the card surface without introducing drag/drop yet.
- Remove visible author attribution from cards.
- Convert edit to click-on-text inline editing.
- Replace delete button with subtle top-right `x` affordance.
- Reduce vote controls to compact `+` and `-` presentation with correct enable/disable behavior.

5. Close the sprint with focused verification.
- Add/expand automated checks for banner layout state, column title persistence, inline edit flows, and dev-runner shutdown behavior.
- Run manual QA on multi-tab heading edits, card edits, vote decrement rules, and repeated `npm run dev` startup/shutdown cycles.
- Leave drag/drop and merge behavior out of Sprint 4 except for any structure needed to support Sprint 5.

### Product manager comments on Sprint 4 execution plan
- PM comment: sequence is correct. The dev-runner shutdown fix should happen first because unstable local workflow will slow every remaining task in this phase.
- PM comment: do not let the DX fix expand into a general tooling refactor. Limit it to clean process orchestration, signal handling, and a verifiable `npm run dev` shutdown contract.
- PM comment: participant context in the banner must remain legible on laptop-width screens; compact should not mean hidden.
- PM comment: inline column-title editing and card-surface simplification are the user-visible centerpieces of Sprint 4 and should be demoable by mid-sprint.
- PM comment: Sprint 4 is successful only if the board feels noticeably lighter while collaboration and persistence remain intact.

### Sprint 5 (Week 5): Direct manipulation movement and merge
- Planned load: ~72,000 tokens
- Tickets:
- I-02 Drag-and-drop reorder across and within columns (~22k)
- I-03 Merge-on-drop behavior with vote transfer (~18k)
- Keyboard fallback for reorder/move/merge-critical actions (~10k)
- K-01 partial tests for drag/drop, merge text formatting, and post-merge vote totals (~12k)
- Exploratory QA cycle for merge versus reorder clarity (~10k)
- Shippable value:
- Users can move and combine cards through direct manipulation rather than directional buttons.
- Quality gates:
- Drop-position highlight is unambiguous for top, between, and bottom placements.
- Merge occurs only on direct drop onto card body.
- Votes transfer correctly from removed card to surviving target card.

### Sprint 6 (Week 6): Collaboration hardening and release readiness
- Planned load: ~68,000 tokens
- Tickets:
- J-01 Shared realtime coverage for all new mutations (~18k)
- J-02 Persist renamed columns and merged state (~14k)
- K-01 finalize regression suite for title edits, drag/drop, merge, collaboration, and persistence (~16k)
- K-02 Exploratory QA script and bug triage pass (~8k)
- Release hardening/refactor budget (~12k)
- Shippable value:
- The redesigned board remains collaborative, persistent, and release-ready after the interaction overhaul.
- Quality gates:
- Two-client collaboration is verified for title edits, inline card edits, drag moves, merges, deletes, and votes.
- Reload restores renamed columns, merged card content, ordering, and votes.
- No critical regressions remain in join/create/export/basic board flows.

### Review points for next phase
- End Sprint 4: confirm layout simplification and inline editing direction are aligned with product intent.
- End Sprint 5: confirm drag/drop and merge behavior are understandable and safe enough to continue to hardening.
- End Sprint 6: confirm redesigned collaborative board is ready for active team use.

### Product review and alignment (March 10, 2026)
- PM review: aligned with the new requirements overall.
- PM adjustment: Sprint 4 must include the full card-surface simplification needed to remove visible button-heavy card actions from user-facing flows; do not defer the minimalist card presentation into Sprint 5 except for drag/drop-specific controls.
- PM adjustment: Sprint 6 must explicitly treat collaborative reliability and stored-state correctness as release blockers, even if the visual redesign is otherwise complete.
- Result: sprint plan approved with those emphasis changes incorporated into execution priorities.

