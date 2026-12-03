# CI

Every pull request runs `.github/workflows/ci.yml`: `npm ci`, `npx tsc --noEmit`, `npm test`, `npm run build` (with `PAGES_BASE=/Cohort-Future-2/`) on Node 20 and 22, then a Docker image build. Any non-zero exit fails the check.
