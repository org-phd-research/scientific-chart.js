# Scientific.js

Scientific plotting workspace powered by [rdaia/Chart.js](https://github.com/rdaia/Chart.js), with logarithmic axes, uncertainty bars and bands, heatmap and contour examples, LaTeX labels, CSV import, and SVG / PNG figure export.

## Two targets, one UI

- **Lovable preview**: TanStack Start at the repository root. Run `bun install` then `bun run dev`.
- **GitHub Pages**: the self-contained static overlay in [`scientific/`](scientific/README.md). Run `bun install --cwd scientific --frozen-lockfile` then `bun run --cwd scientific build`. Output is `scientific/dist`.

The chart engine is the user's fork snapshot at `vendor/chartjs/source`, with provenance and MIT license alongside it. No npm Chart.js replacement is used.

## Cherry-pick portability

Only commit **`1030c7c` — Add portable scientific plotting overlay**, which contains only `scientific/` paths, should be cherry-picked onto your Chart.js fork or a future upstream revision. The Lovable integration commit is separate. The overlay build reads the adjacent Chart.js `src/index.ts` and regenerates its bundled engine. See the overlay README for build, tests, compatibility limits, and deployment steps.

## Deploy free on GitHub Pages

The workflow `.github/workflows/scientific-pages.yml` is manual. In the target public repository, set **Settings → Pages → Source → GitHub Actions**, then run **Actions → Deploy scientific workspace to GitHub Pages**. When applying only the overlay to Chart.js, copy the provided workflow from `scientific/github-pages.yml` separately first.

GitHub Pages has not been deployed by this project. Lovable's Publish button publishes to Lovable, not GitHub Pages.

## Current limitations

Heatmaps and contours use a synthetic Gaussian example, not imported fields. LaTeX is typeset in the workspace; exported labels are simplified Unicode. PNG and SVG export are available, PDF export is not. Data is session-only and refresh restores examples. Large-scale HPC performance and future upstream compatibility require further validation.

The overlay patch passed a dry-run against the downloaded fork snapshot. Both targets passed browser checks; 10 tests pass. This does not test cherry-picking across remote repositories or guarantee future Chart.js API compatibility.
