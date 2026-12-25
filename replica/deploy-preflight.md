# Stage 11 — Deploy preflight

## Current safety boundary

- Development branch: `replica-skill-improvements`.
- Production branch: `main`.
- No merge or production deployment has been performed.
- `.github/workflows/branch-validation.yml` validates only the development branch.
- `.github/workflows/deploy.yml` runs on pushes to `main` or `master`, so merging to `main` automatically starts the production GitHub Pages deployment.

## Required before merge

- [ ] All 11 adaptation stages reviewed and their evidence/artifacts recorded.
- [x] Publish only the confirmed hourly Sedan 1–2 hour rate; longer packages remain quote-only until approved.
- [ ] Customer trust claims and remaining operational promises are substantiated or removed.
- [x] Automated branch validation passed on code commit `2f9f1fd24a851d71b92f64a68f4a751f1ed3ca1f` (run `51822802276`).
- [ ] Manual mobile and desktop booking/WhatsApp checks pass.
- [x] Automated SEO metadata, generated-page, consent-gating, and conversion-tracking regression checks pass (run `51822802276`).
- [ ] Manually verify actual tag requests, page speed, structured data, and production-domain links.
- [ ] Final diff against `main` reviewed.
- [ ] User explicitly approves merge and the resulting live deployment.

## After approval

1. Re-check branch head and compare against `main`.
2. Open/review the pull request.
3. Merge only after explicit approval.
4. Watch the production Pages workflow to completion.
5. Confirm the deployed URL and smoke-test the live site.
6. Report the actual deployment result; never call it live until the workflow succeeds.
