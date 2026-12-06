# GitHub web setup (no GitHub CLI)

## Publish the starter
1. Create public repository `anuljain23/finedge` at https://github.com/new, with default branch `main` and an initial README. If the old repo already exists, rename it under Settings > General (or migrate via a reviewed PR rather than overwriting existing work). GitHub Desktop is recommended for importing nested files and dotfiles: clone, copy the **contents** of the extracted `finedge` folder into the clone (not a nested folder), then commit and push the initial scaffold before protection is enabled.
2. Before uploading, run `npm install` in `backend/` to create `backend/package-lock.json`, then `npm run test:coverage`. Fix failures. Commit the lockfile and ensure `.github/`, `.gitignore`, `backend/.env.example`, `backend/` and `frontend/README.md` are included. Never commit `node_modules`, `.env` or runtime data.
3. In Actions, confirm CI runs and passes. If Actions is disabled, Settings > Actions > General: allow GitHub Actions, use read-only workflow permissions, and leave permission for Actions to create/approve PRs disabled. The workflow runs on PRs and pushes to main/master; no path filters. Its required job is `test-and-coverage` (80% line and function coverage of backend src, excluding the server entrypoint). Manual dispatch is also enabled.
4. Settings > General > Pull Requests: enable squash merge, disable merge commits and rebase merge if desired, disable auto-merge, enable automatic deletion of head branches.

## Ruleset A — Protect default branch
Settings > Rules > Rulesets > New ruleset > New branch ruleset.
- Name `Protect Main Branch`, enforcement Active, bypass list empty.
- Target: Include default branch. If both main and master are long-lived, explicitly include both.
- Enable Restrict deletions, Block force pushes, Require linear history, Require a pull request before merging, Require status checks to pass.
- Pull request settings: 1 approval, dismiss stale approvals, require code owner review, require approval of most recent reviewable push by someone else, require conversation resolution, squash only (if offered).
- Required checks: select the actual successful `test-and-coverage` check (GitHub Actions source if offered), and require branches up to date before merging. A check needs a successful run in the last 7 days to be selectable. Save. Do not enable Restrict updates on this ruleset.

`.github/CODEOWNERS` already contains `* @anuljain23`. The owner cannot review their own PR; if the owner contributes, coordinate a trusted second code owner with write access. Multiple owners on the same pattern are alternatives, not mandatory joint reviewers. If strict owner approval is essential, use the owner-only merge rule below to retain final control.

## Ruleset B — Owner only merge (optional, recommended for sole merge authority)
If contributors may merge after your approval, Ruleset A is enough. If you want only the admin to merge, create a separate active `Owner Only Merge` ruleset on the same branch(es). Enable only Restrict updates, and add Repository admin to its bypass list with **For pull requests only**. Keep Ruleset A free of bypasses: the rules apply together. Make sure you are the only repository admin. If the option is unavailable on your repository, use fork-based contributions (no write access for contributors) with Ruleset A; fork authors can request a review, but cannot merge upstream. Fork authors cannot satisfy required reviews without write access. Keep another trusted write-access reviewer if you author PRs and need a non-self approval.

## Invite team and verify
Settings > Collaborators > Add people. Do not grant admin privileges. Create the four issues in TEAM_PLAN.md, assign them, and have contributors branch off main. Test a failing test/coverage PR, passing CI without approval, a new commit after approval, unresolved conversations, and direct push rejection. With Ruleset B, verify an approved contributor PR still cannot be merged by that contributor, while the owner can merge. Owners can edit repository rules, so protections are operational controls rather than immutable restrictions.

## Future frontend
When a frontend exists, add a separate CI job with `working-directory: frontend`, `cache-dependency-path: frontend/package-lock.json`, `npm ci`, test/coverage, and build commands. Make it required only after successful runs; do not require a placeholder/skipped workflow. Keep backend check required for all PRs. Extend CODEOWNERS only as needed and review CI/config changes carefully.

Official docs:
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets
- https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks
