import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  FileChartColumn,
  FileText,
  FolderOpen,
  Github,
  Grid2X2,
  Layers,
  Maximize2,
  Moon,
  Sun,
  Plus,
  RotateCcw,
  Settings2,
  Upload,
  X,
} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "./ui/dropdown-menu";
import { Switch } from "./ui/switch";
import { Plot } from "./Plot";
import { parseCSV, scientific, type PlotMode } from "./data";
import { figureSVG, downloadBlob, exportPNG } from "./export";
import { readDarkTheme, saveDarkTheme, readThemeColor, saveThemeColor, isThemeColor, THEME_COLORS, type ThemeColor } from "./theme";
import type { LineStyle } from "./line-style";
import { MARKERS, markerSVG, type MarkerShape } from "./marker";
import { createSeries, initialSeries, updateSeries, type DataSeries } from "./series";
function MarkerPreview({ shape, filled }: { shape: MarkerShape; filled: boolean }) {
  return <svg className="marker-preview" viewBox="-6 -6 12 12" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markerSVG(shape, filled, 0, 0, "currentColor", "var(--background)") }} />;
}
function MathLabel({ value }: { value: string }) {
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(value, {
          throwOnError: false,
          output: "html",
          strict: "ignore",
        }),
      }}
    />
  );
}
const titles: Record<PlotMode, string> = {
  convergence: "Solver convergence",
  heatmap: "Scalar field",
  contours: "Field contours",
};
const descriptions: Record<PlotMode, string> = {
  convergence: "Residual norm across solver iterations",
  heatmap: "Two-dimensional Gaussian scalar field",
  contours: "Isolines of a two-dimensional Gaussian field",
};
function MiniPlot({ mode }: { mode: PlotMode }) {
  return (
    <svg viewBox="0 0 170 55" aria-hidden="true">
      {mode === "convergence" ? (
        <>
          <path
            d="M8 9 Q28 9 43 24 T82 37 T124 43 L163 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M8 12 Q35 15 55 23 T108 33 L163 40"
            fill="none"
            stroke="currentColor"
            strokeDasharray="4 3"
            opacity=".4"
          />
        </>
      ) : mode === "heatmap" ? (
        Array.from({ length: 50 }, (_, i) => (
          <rect
            key={i}
            x={(i % 10) * 16 + 5}
            y={Math.floor(i / 10) * 9 + 5}
            width="15"
            height="8"
            fill={`hsl(${160 + (i % 10) * 5},${30 + Math.sin(i) * 20}%,${40 + Math.cos(i * 0.5) * 20}%)`}
          />
        ))
      ) : (
        [0, 1, 2, 3, 4].map((i) => (
          <ellipse
            key={i}
            cx="82"
            cy="28"
            rx={15 + i * 14}
            ry={5 + i * 4}
            fill="none"
            stroke="currentColor"
            opacity={1 - i * 0.15}
            transform="rotate(-12 82 28)"
          />
        ))
      )}
    </svg>
  );
}
export function Workspace() {
  const [dark, setDark] = useState(false);
  const [themeColor, setThemeColor] = useState<ThemeColor>("green");
  useEffect(() => {
    setDark(readDarkTheme());
    setThemeColor(readThemeColor());
  }, []);
  useEffect(() => {
    document.documentElement.dataset["themeColor"] = themeColor;
    return () => { delete document.documentElement.dataset["themeColor"]; };
  }, [themeColor]);
  const changeThemeColor = (value: string) => {
    if (!isThemeColor(value)) return;
    setThemeColor(value);
    saveThemeColor(value);
  };
  const toggleTheme = () => {
    const nextDark = !dark;
    setDark(nextDark);
    saveDarkTheme(nextDark);
  };
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  const [mode, setMode] = useState<PlotMode>("convergence"),
    [series, setSeries] = useState<DataSeries[]>(initialSeries),
    [activeId, setActiveId] = useState("conjugate"),
    [importMode, setImportMode] = useState<"add" | "replace">("add"),
    [importName, setImportName] = useState(""),
    [importFilename, setImportFilename] = useState("imported.csv"),
    [log, setLog] = useState(true),
    [xLabel, setXLabel] = useState("k"),
    [yLabel, setYLabel] = useState("\\lVert r_k \\rVert_2"),
    [reset, setReset] = useState(0),
    [ready, setReady] = useState(false),
    [engineVersion, setEngineVersion] = useState("4.6.3"),
    [tab, setTab] = useState("data"),
    [modal, setModal] = useState<"docs" | "import" | null>(null),
    [csv, setCSV] = useState(
      "x,y,error\n0,1,0.1\n10,0.65,0.08\n20,0.35,0.04\n30,0.12,0.02\n40,0.03,0.005",
    ),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const active = series.find((item) => item.id === activeId) ?? series[0]!;
  const { points, filename, lineStyle, markerShape, markerFilled, errors, band } = active;
  const editActive = (patch: Partial<Omit<DataSeries, "id">>) => setSeries((items) => updateSeries(items, active.id, patch));
  const setLineStyle = (value: LineStyle) => editActive({ lineStyle: value });
  const setMarkerShape = (value: MarkerShape) => editActive({ markerShape: value });
  const setMarkerFilled = (value: boolean) => editActive({ markerFilled: value });
  const setErrors = (value: boolean) => editActive({ errors: value });
  const setBand = (value: boolean) => editActive({ band: value });
  const file = useRef<HTMLInputElement>(null);
  const select = (m: PlotMode) => {
    setMode(m);
    setReset((v) => v + 1);
    setXLabel(m === "convergence" ? "k" : "x");
    setYLabel(m === "convergence" ? "\\lVert r_k \\rVert_2" : "y");
    setMessage("");
  };
  const figure = () =>
    figureSVG({ mode, series, points, log, errors, band, comparison: false, xLabel, yLabel, title: titles[mode] });
  const exportFigure = async (format: "svg" | "png") => {
    try {
      setBusy(true);
      if (format === "svg")
        downloadBlob(new Blob([figure()], { type: "image/svg+xml" }), "scientific-figure.svg");
      else await exportPNG(figure());
      setMessage(`${format.toUpperCase()} figure exported.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setBusy(false);
    }
  };
  const importData = (value: string, name = "imported.csv") => {
    try {
      const rows = parseCSV(value);
      if (log && rows.some((p) => p.y <= 0))
        throw new Error("Turn off the logarithmic Y axis before importing non-positive values.");
      if (importMode === "replace") {
        editActive({ points: rows, filename: name, name: importName.trim() || active.name });
      } else {
        const id = crypto.randomUUID();
        const item = createSeries(id, importName.trim() || name.replace(/\.csv$/i, ""), rows, name, series.length);
        setSeries((items) => [...items, item]);
        setActiveId(id);
      }
      setImportName("");
      setMode("convergence");
      setXLabel("x");
      setYLabel("y");
      setModal(null);
      setReset((v) => v + 1);
      setMessage(`Imported ${rows.length} data points. Your file stays in this browser session.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not import this file.");
    }
  };
  return (
    <div className="workspace">
      <aside className="sidebar">
        <a
          className="brand"
          href="https://github.com/rdaia/Chart.js"
          target="_blank"
          rel="noreferrer"
        >
          <span className="brand-mark">∿</span>
          <span>
            scientific<span className="brand-dot">.js</span>
          </span>
        </a>
        <span className="sidebar-caption">A CHART.JS SCIENTIFIC WORKSPACE</span>
        <div className="project-switch">
          <div className="project-avatar">RD</div>
          <div>
            <strong>Research workspace</strong>
            <small>Local session</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active" onClick={() => select("convergence")}>
          <FileChartColumn size={17} />
          Plot workspace<span className="nav-count">3</span>
        </button>
        <button
          className="nav-item"
          onClick={() =>
            document.getElementById("examples")?.scrollIntoView({ behavior: "smooth" })
          }
        >
          <Grid2X2 size={17} />
          Examples
          <ArrowUpRight size={14} />
        </button>
        <button className="nav-item" onClick={() => setModal("docs")}>
          <BookOpen size={17} />
          Documentation
        </button>
        <div className="nav-label project-label">
          PROJECT FILES
          <button
            aria-label="Import a new dataset"
            onClick={() => {
              setImportMode("add");
              setImportName("");
              setMessage("");
              setModal("import");
            }}
          >
            <Plus size={15} />
          </button>
        </div>
        <div className="folder">
          <ChevronDown size={14} />
          <FolderOpen size={16} /> scientific-plots
        </div>
        {(["convergence", "heatmap", "contours"] as PlotMode[]).map((m) => (
          <button
            key={m}
            className={`file-item ${mode === m ? "selected" : ""}`}
            onClick={() => select(m)}
          >
            <FileText size={14} />
            {m === "convergence"
              ? filename
              : m === "heatmap"
                ? "scalar-field.csv"
                : "contours.json"}
            {mode === m && <span className="file-dot" />}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="fork-card">
            <Github size={19} />
            <strong>Built on your fork</strong>
            <p>rdaia / Chart.js</p>
            <a href="https://github.com/rdaia/Chart.js" target="_blank" rel="noreferrer">
              View repository <ArrowUpRight size={13} />
            </a>
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" /> Browser-only · no server
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace
            <ChevronRight size={14} />
            <span>Scientific plots</span>
          </div>
          <div className="topbar-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="theme-color-toggle" aria-label={`Theme color: ${themeColor}`}>
                  <span className={`theme-swatch swatch-${themeColor}`} aria-hidden="true" />
                  <span className="theme-color-name">{themeColor}</span>
                  <ChevronDown size={13} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" aria-label="Theme color">
                <DropdownMenuRadioGroup value={themeColor} onValueChange={changeThemeColor}>
                  {THEME_COLORS.map((color) => (
                    <DropdownMenuRadioItem key={color} value={color} className="theme-color-option">
                      <span className={`theme-swatch swatch-${color}`} aria-hidden="true" />
                      {color.charAt(0).toUpperCase() + color.slice(1)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              className="theme-toggle"
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={dark}
              onClick={toggleTheme}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <a href="https://github.com/rdaia/Chart.js" target="_blank" rel="noreferrer">
              <Github size={16} />
              <span>rdaia/Chart.js</span>
              <ArrowUpRight size={13} />
            </a>
            <span className="version">v{engineVersion}</span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="status-dot" /> SCIENTIFIC COMPUTING
              </div>
              <h1>
                Make your data <em>meaningful.</em>
              </h1>
              <p>From simulation to publication. Precise plots, built for science.</p>
            </div>
            <button
              className="button secondary"
              onClick={() => {
                setImportMode("add");
                setImportName("");
                setMessage("");
                setModal("import");
              }}
            >
              <Upload size={16} />
              Import data
            </button>
          </div>
          <div className="workbench">
            <div className="plot-main">
              <div className="plot-toolbar">
                <div className="plot-tabs" role="group" aria-label="Plot type">
                  <button
                    className={mode === "convergence" ? "chosen" : ""}
                    onClick={() => select("convergence")}
                  >
                    <Activity size={15} />
                    Line plot
                  </button>
                  <button
                    className={mode === "heatmap" ? "chosen" : ""}
                    onClick={() => select("heatmap")}
                  >
                    <Grid2X2 size={15} />
                    Heatmap
                  </button>
                  <button
                    className={mode === "contours" ? "chosen" : ""}
                    onClick={() => select("contours")}
                  >
                    <Layers size={15} />
                    Contours
                  </button>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="button primary export-button" disabled={busy || !ready}>
                      <Download size={15} />
                      {busy ? "Exporting…" : "Export figure"}
                      <ChevronDown size={13} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => void exportFigure("svg")}>
                      SVG · editable vector
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => void exportFigure("png")}>
                      PNG · high resolution
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="figure-heading">
                <div>
                  <h2>{titles[mode]}</h2>
                  <p>{descriptions[mode]}</p>
                </div>
                <span className="example-badge">
                  {filename === "convergence.csv" ? "Example data" : "Session data"}
                </span>
              </div>
              <div className="plot-frame">
                <div className="y-math">
                  <MathLabel value={yLabel} />
                </div>
                <div className="canvas-wrap">
                  <Plot
                    series={series}
                    dark={dark}
                    mode={mode}
                    log={log}
                    reset={reset}
                    onReady={(version) => {
                      setEngineVersion(version);
                      setReady(true);
                    }}
                  />
                </div>
                <div className="x-math">
                  <MathLabel value={xLabel} />
                  {mode === "convergence" && xLabel === "k" && <span> (iteration)</span>}
                </div>
              </div>
              {mode === "convergence" ? (
                <div className="plot-legend">
                  {series.filter((item) => item.visible).map((item) => (
                    <span key={item.id}>
                      <span className="series-symbol" style={{ color: item.color }}>
                        {item.lineStyle !== "dots" && <i className="legend-line" style={{ borderColor: item.color, borderTopStyle: item.dashed ? "dashed" : "solid" }} />}
                        {item.lineStyle !== "lines" && <MarkerPreview shape={item.markerShape} filled={item.markerFilled} />}
                      </span>
                      {item.name}
                      {item.band && <span> (±1σ)</span>}
                    </span>
                  ))}
                  {!series.some((item) => item.visible) && <span>No visible series. Enable a series in Plot settings.</span>}
                </div>
              ) : (
                <div className="colorbar">
                  <span>0.0</span>
                  <div />
                  <span>1.0</span>
                  <small>Field amplitude</small>
                </div>
              )}
              <div className="plot-footnote">
                <span>
                  <Maximize2 size={13} /> Scroll to zoom · drag to pan · pinch on touch
                </span>
                <button onClick={() => setReset((v) => v + 1)}>
                  <RotateCcw size={13} />
                  Reset view
                </button>
              </div>
              <div className="data-area">
                <div className="data-toolbar">
                  <div>
                    <button
                      className={tab === "data" ? "active-tab" : ""}
                      onClick={() => setTab("data")}
                    >
                      <FileText size={14} />
                      Data preview
                    </button>
                    <button
                      className={tab === "code" ? "active-tab" : ""}
                      onClick={() => setTab("code")}
                    >
                      <Code2 size={14} />
                      Configuration
                    </button>
                  </div>
                  <span>{mode === "convergence" ? `${active.name} · ${points.length} points` : "50 × 50 grid"}</span>
                </div>
                {tab === "data" ? (
                  mode === "convergence" ? (
                    <>
                      <table>
                        <thead>
                          <tr>
                            <th>ITERATION, x</th>
                            <th>RESIDUAL, y</th>
                            <th>UNCERTAINTY, σ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {points.slice(0, 4).map((p, i) => (
                            <tr key={i}>
                              <td>{p.x}</td>
                              <td>{p.y.toExponential(4)}</td>
                              <td>{p.error.toExponential(4)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="data-summary">
                        Showing {Math.min(4, points.length)} of {points.length} rows{" "}
                        <span>CSV · float64</span>
                      </div>
                    </>
                  ) : (
                    <div className="field-info">
                      Synthetic Gaussian field · 2,500 samples · domain [−3, 3]²
                      <br />
                      <span>
                        {mode === "contours"
                          ? "9 contour levels computed with marching squares."
                          : "Viridis colour map, amplitude from 0 to 1."}
                      </span>
                    </div>
                  )
                ) : (
                  <pre>
                    {JSON.stringify(
                      {
                        engine: "rdaia/Chart.js",
                        version: engineVersion,
                        type: mode,
                        ...(mode === "convergence" ? { series: series.map(({ points: rows, ...settings }) => ({ ...settings, samples: rows.length })) } : {}),
                        scales: { y: mode === "convergence" && log ? "logarithmic" : "linear" },
                        uncertainty: { bars: errors, band },
                        labels: { x: xLabel, y: yLabel },
                      },
                      null,
                      2,
                    )}
                  </pre>
                )}
              </div>
            </div>
            <aside className="settings">
              <h3>
                <Settings2 size={16} />
                Plot settings
              </h3>
              {mode === "convergence" && (
                <section>
                  <h4>DATA SERIES</h4>
                  <div className="series-picker" role="group" aria-label="Data series">
                    {series.map((item) => (
                      <button key={item.id} className={item.id === active.id ? "selected" : ""} aria-pressed={item.id === active.id} onClick={() => setActiveId(item.id)}>
                        <span className="series-dot" style={{ background: item.color }} />
                        <span>{item.name}{!item.visible && " (hidden)"}</span>
                      </button>
                    ))}
                  </div>
                  <button className="button secondary add-series" onClick={() => { setImportMode("add"); setImportName(""); setMessage(""); setModal("import"); }}><Plus size={14} />Add series</button>
                  <label className="input-label" htmlFor="series-name">Series name</label>
                  <input id="series-name" value={active.name} onChange={(e) => editActive({ name: e.target.value })} />
                  <div className="setting-row">
                    <label htmlFor="series-color">Series color</label>
                    <input id="series-color" type="color" value={active.color} onChange={(e) => editActive({ color: e.target.value })} />
                  </div>
                  <div className="setting-row">
                    <label htmlFor="series-visible">Show series</label>
                    <Switch id="series-visible" checked={active.visible} onCheckedChange={(v) => editActive({ visible: v })} />
                  </div>
                  <button className="remove-series" disabled={series.length === 1} onClick={() => {
                    const remaining = series.filter((item) => item.id !== active.id);
                    if (remaining.length) { setSeries(remaining); setActiveId(remaining[0]!.id); }
                  }}>Remove selected series</button>
                  <h4 className="marker-heading">LINE STYLE · SELECTED SERIES</h4>
                  <div className="line-style-options" role="radiogroup" aria-label="Line plot style">
                    {([
                      ["both", "Lines + dots"],
                      ["dots", "Dots only"],
                      ["lines", "Lines only"],
                    ] as const).map(([value, label]) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name="line-style"
                          value={value}
                          checked={lineStyle === value}
                          onChange={() => setLineStyle(value)}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <p className="line-style-note">Applies only to the selected series, including exports.</p>
                  <div className="setting-row">
                    <label htmlFor="dashed-line">Dashed line</label>
                    <Switch id="dashed-line" checked={active.dashed} onCheckedChange={(v) => editActive({ dashed: v })} disabled={lineStyle === "dots"} />
                  </div>
                  <h4 className="marker-heading">MARKER SHAPE</h4>
                  <div className="marker-options" role="radiogroup" aria-label="Marker shape">
                    {MARKERS.map(([value, label]) => (
                      <label key={value}>
                        <input type="radio" name="marker-shape" checked={markerShape === value} disabled={lineStyle === "lines"} onChange={() => setMarkerShape(value)} />
                        <MarkerPreview shape={value} filled={markerFilled} />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="setting-row">
                    <label htmlFor="filled-markers">Filled markers</label>
                    <Switch id="filled-markers" checked={markerFilled} onCheckedChange={setMarkerFilled} disabled={lineStyle === "lines" || markerShape === "plus" || markerShape === "cross"} />
                  </div>
                  {lineStyle === "lines" && <p className="line-style-note">Choose dots or lines + dots to show markers.</p>}
                </section>
              )}
              <section>
                <h4>AXES & SCALE</h4>
                <div className="setting-row">
                  <label htmlFor="log-axis">Logarithmic Y axis</label>
                  <Switch
                    id="log-axis"
                    checked={log}
                    disabled={mode !== "convergence"}
                    onCheckedChange={(v) => {
                      if (v && series.some((item) => item.points.some((p) => p.y <= 0))) {
                        setMessage("Logarithmic axes require positive y values.");
                        return;
                      }
                      setLog(v);
                    }}
                  />
                </div>
                <div className="setting-note">Scientific notation on log ticks</div>
                <label className="input-label" htmlFor="x-label">
                  X-axis label <span>LaTeX</span>
                </label>
                <input id="x-label" value={xLabel} onChange={(e) => setXLabel(e.target.value)} />
                <label className="input-label" htmlFor="y-label">
                  Y-axis label <span>LaTeX</span>
                </label>
                <input id="y-label" value={yLabel} onChange={(e) => setYLabel(e.target.value)} />
                <div className="math-preview">
                  <MathLabel value={yLabel} />
                </div>
              </section>
              <section>
                <h4>UNCERTAINTY · SELECTED SERIES</h4>
                <div className="setting-row">
                  <label htmlFor="error-bars">Error bars</label>
                  <Switch
                    id="error-bars"
                    checked={errors}
                    disabled={mode !== "convergence"}
                    onCheckedChange={setErrors}
                  />
                </div>
                <div className="setting-row">
                  <label htmlFor="confidence-band">Confidence band</label>
                  <Switch
                    id="confidence-band"
                    checked={band}
                    disabled={mode !== "convergence"}
                    onCheckedChange={setBand}
                  />
                </div>
                <div className="sigma-note">±1σ · supplied measurement error</div>
              </section>
              <div className="publication-note">
                <FileChartColumn size={20} />
                <strong>Ready for your next paper.</strong>
                <p>Editable SVG vectors or high-resolution PNG. Clean figures, no watermark.</p>
                <small>Exports use full data, not the zoomed view.</small>
              </div>
            </aside>
          </div>
          {message && (
            <div role="status" className="notice">
              {message}
              <button aria-label="Dismiss notification" onClick={() => setMessage("")}>
                <X size={14} />
              </button>
            </div>
          )}
          <section className="examples" id="examples">
            <div className="section-heading">
              <h3>A starting point for every experiment.</h3>
              <span>
                EXPLORE EXAMPLES <ArrowUpRight size={13} />
              </span>
            </div>
            <div className="example-grid">
              {(["convergence", "heatmap", "contours"] as PlotMode[]).map((m, i) => (
                <button
                  key={m}
                  className={`example-card ${mode === m ? "current" : ""}`}
                  onClick={() => select(m)}
                >
                  <div className="example-card-top">
                    <span>
                      0{i + 1} / {["NUMERICAL METHODS", "SIMULATION OUTPUT", "FIELD ANALYSIS"][i]}
                    </span>
                    <ArrowUpRight size={15} />
                  </div>
                  <div className="example-card-bottom">
                    <div>
                      <h4>{titles[m]}</h4>
                      <p>
                        {
                          [
                            "Log axes & uncertainty",
                            "2D fields & colour maps",
                            "Contours & isolines",
                          ][i]
                        }
                      </p>
                    </div>
                    <MiniPlot mode={m} />
                  </div>
                </button>
              ))}
            </div>
          </section>
          <footer className="main-footer">
            <span>Built for curiosity. Designed for precision.</span>
            <span>
              <span className="status-dot" />
              Your data stays in your browser session.
            </span>
          </footer>
        </main>
      </div>
      <Dialog
        open={modal !== null}
        onOpenChange={(v) => {
          if (!v) setModal(null);
        }}
      >
        <DialogContent className="workspace-dialog">
          <DialogHeader>
            <DialogTitle>
              {modal === "import" ? "Import scientific data" : "Your scientific workspace"}
            </DialogTitle>
            <DialogDescription>
              {modal === "import"
                ? "CSV with columns x, y, error. Error is optional. No files are uploaded."
                : "Powered by your Chart.js fork, with scientific extensions."}
            </DialogDescription>
          </DialogHeader>
          {modal === "import" ? (
            <>
              <div className="import-options" role="radiogroup" aria-label="Import destination">
                <label><input type="radio" name="import-mode" checked={importMode === "add"} onChange={() => setImportMode("add")} />Add new series</label>
                <label><input type="radio" name="import-mode" checked={importMode === "replace"} onChange={() => setImportMode("replace")} />Replace selected series</label>
              </div>
              <p className="line-style-note">Selected: {active.name}. Adding a series keeps all existing data and styles.</p>
              <label className="input-label" htmlFor="import-series-name">New series name (optional)</label>
              <input id="import-series-name" className="import-name" value={importName} onChange={(e) => setImportName(e.target.value)} />
              <input
                ref={file}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                aria-label="CSV file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    void f
                      .text()
                      .then((text) => {
                        setCSV(text);
                        setImportFilename(f.name);
                      })
                      .catch(() => setMessage("Could not read this file."));
                }}
              />
              <button className="button secondary" onClick={() => file.current?.click()}>
                <Upload size={15} />
                Choose CSV file
              </button>
              <label className="input-label" htmlFor="csv-data">
                Or paste your data
              </label>
              <textarea
                id="csv-data"
                value={csv}
                onChange={(e) => setCSV(e.target.value)}
                rows={8}
              />
              {message && <p role="alert">{message}</p>}
              <button
                className="button primary"
                onClick={() =>
                  importData(csv, importFilename)
                }
              >
                Import dataset
              </button>
            </>
          ) : (
            <div className="docs-content">
              <h4>1. Bring your measurements</h4>
              <p>
                Import numeric CSV data (x, y, optional non-negative error). Data is kept only for
                this session; reload restores the synthetic example.
              </p>
              <h4>2. Make the uncertainty visible</h4>
              <p>
                Use logarithmic Y axes for positive values. Error bars and bands use the supplied
                ±1σ error. Select a series to change its line style, markers, color, or uncertainty independently. Add CSV files as new series or replace the selected series.
              </p>
              <h4>3. Explore a field</h4>
              <p>
                Heatmaps and contours currently use a synthetic Gaussian field. Contours are
                computed at nine amplitude levels using marching squares.
              </p>
              <h4>4. Export a publication figure</h4>
              <p>
                SVG contains editable vectors. PNG is 3000 pixels wide, with extra height for the series legend. Exports show the full
                data. LaTeX is typeset in the workspace; exported labels use simplified Unicode
                text.
              </p>
              <h4>GitHub Pages deployment</h4>
              <p>
                A separate static target uses this same workspace without a server. See the project
                README for deployment steps. No GitHub deployment has been made yet.
              </p>
              <a href="https://github.com/rdaia/Chart.js" target="_blank" rel="noreferrer">
                Open your Chart.js fork <ArrowUpRight size={14} />
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
