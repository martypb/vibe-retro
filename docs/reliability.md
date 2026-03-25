# Reliability Plan

## Browser Support

Top tier:
- macOS Chrome
- macOS Firefox

Second tier:
- Windows Chrome
- Windows Edge
- macOS Safari

Support expectations:
- Top-tier targets must pass automated smoke coverage and manual release checks before live use.
- Second-tier targets must pass manual smoke checks before live use and should be added to automated coverage as the test matrix grows.

## Release Checklist

Before using Retro Board in a live retrospective:

1. Run `npm run lint`
2. Run `npm run test`
3. Run `npm run build`
4. Optionally run `npm run test:http --workspace backend` in a host environment that allows listener binding
5. Run `npm run test:e2e`
6. Manually smoke test the latest build in:
   - macOS Chrome
   - macOS Firefox
7. Manually smoke test the release candidate in at least one second-tier browser:
   - Windows Edge or macOS Safari
8. Verify the core retro flow:
   - create a titled retro
   - join from the shared link
   - remembered-name rejoin works
   - add cards in both discussion columns
   - cast and remove votes
   - sort by votes
   - capture an action card
   - merge and split a duplicate

## Risk Hotspots

Highest-risk behaviors that deserve focused testing:
- shared-link join and remembered identity
- merge and split with votes preserved
- drag reorder and drag merge interactions
- reconnect/live refresh behavior
- vote limit updates after votes already exist

## Current Gaps

- Merge/split is not yet covered by the frontend browser smoke test.
- Mobile/touch behavior still needs a dedicated fallback plan and device coverage.
- Backend HTTP integration tests are optional and should be run in an environment where local listener binding is allowed.
