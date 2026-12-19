# Scientific Chart.js overlay

This directory is self-contained. Apply its commit on top of any compatible Chart.js checkout without modifying upstream `src/`, tests, package manifests, or build configuration. Chart.js remains the rendering engine; uncertainty and field rendering are plugins.

## Run on your Chart.js fork

```sh
cd scientific
bun install --frozen-lockfile
bun run dev
```

`build:engine` bundles `../src/index.ts` from the **current checkout**, not an npm Chart.js release. In the Lovable preview repository it falls back to the vendored fork snapshot at `../vendor/chartjs/source/index.ts`. Set `CHART_SOURCE` to an absolute source entry to override it. Bundling is an explicit build step, never an install lifecycle hook.

## Carry additions to a new upstream revision

Cherry-pick the commit whose message is **Add portable scientific plotting overlay** (only `scientific/` paths) onto your newly updated Chart.js branch, then run:

```sh
cd scientific
bun install --frozen-lockfile
bun run build
bun run test
```

The bundled engine is rebuilt from that branch's source. This avoids conflicts with upstream files; it does not guarantee API compatibility with future Chart.js major versions. The adapter boundary is `src/Plot.tsx` and `src/chart-engine.d.ts`. The included generated engine is the preview snapshot; rebuilding always replaces it.

**Do not cherry-pick the Lovable integration commit** into the Chart.js library repository: it contains the preview scaffold and fork snapshot, not the portable additions.

## Free GitHub Pages hosting

1. Keep the repository public for GitHub Free Pages hosting.
2. Copy `scientific/github-pages.yml` to `.github/workflows/scientific-pages.yml` in your Chart.js repository. Commit this optional deployment file separately.
3. In your GitHub repository, open **Settings → Pages → Build and deployment → Source**, and select **GitHub Actions**.
4. Open **Actions → Deploy scientific workspace to GitHub Pages → Run workflow** on the branch containing the overlay.

The workflow installs only the overlay dependencies, builds the adjacent Chart.js source, and deploys `scientific/dist`. Relative asset paths work under `/Chart.js/` and other repository names. Deployment is manual so updating upstream does not unexpectedly publish. The workflow requires a Bun-compatible runtime; dependencies and lockfile are scoped to this directory. No backend, paid hosting, login, or runtime secrets are required.

## Initial feature scope

- Line plots: numeric CSV import (`x,y,error`), linear or logarithmic Y axis, scientific tick notation, measurement uncertainty bars and ±1σ bands.
- Fields: built-in synthetic Gaussian heatmap, Viridis colour bar, nine marching-squares contour levels. Field CSV import is **not implemented**.
- Math labels: KaTeX in the workspace. Exported labels use simplified Unicode (not full TeX vectors).
- Export: editable vector SVG and 3000 × 1950 PNG. Exports use full data, not the current zoom. No PDF export yet.
- Interaction: cursor-anchored wheel/trackpad zoom, drag pan, touch pinch, and reset.

Data stays in memory for the current browser session. Refresh restores the synthetic examples. This is a starting workspace, not yet a validated high-performance computing visualization library; no large-dataset performance claim is made.

## Verification

`bun run test` covers data parsing, uncertainty ranges, log-axis rules, contour generation, notation, and SVG structure. `bun run build` exercises the current Chart.js source and static deployment output. Re-run both after every upstream update, followed by a browser smoke test of all three plot modes and exports.
