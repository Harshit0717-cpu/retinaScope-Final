"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, MapPinOff, RotateCcw } from "lucide-react";

type Place = { state: string; district: string; priority: string };
type Row = Place & {
  district_code: number;
  estimated_annual_screening_demand: number;
  estimated_screening_capacity: number;
  capacity_gap: number;
};
type Shape = Place & {
  id: string;
  path: string;
  bbox: [number, number, number, number];
  capacityGap: number;
};
export type Asset = { records: Row[]; mapFeatures: Shape[]; coverage?: { unmappedRecords?: number } };

const priorities = ["Low", "Moderate", "High", "Critical"];
const format = new Intl.NumberFormat("en-IN").format;
const pageSize = 6;
const keyOf = (place: Place) => place.state + "::" + place.district;

function bounds(shapes: Shape[]) {
  const x = Math.min(...shapes.map(({ bbox }) => bbox[0]));
  const y = Math.min(...shapes.map(({ bbox }) => bbox[1]));
  const w = Math.max(...shapes.map(({ bbox }) => bbox[0] + bbox[2])) - x;
  const h = Math.max(...shapes.map(({ bbox }) => bbox[1] + bbox[3])) - y;
  const p = Math.max(w, h) * 0.035;
  return [x - p, y - p, w + 2 * p, h + 2 * p].join(" ");
}

export default function Districts({ data }: { data: Asset }) {
  const [state, setState] = useState("");
  const [priority, setPriority] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(0);
  const states = useMemo(() => Array.from(new Set(data.records.map((r) => r.state))).sort(), [data]);
  const { rows, shapes, box, metrics } = useMemo(() => {
    const matches = (r: Place) => (!state || state === r.state) && (!priority || priority === r.priority);
    const rows = data.records
      .filter(matches)
      .sort((a, b) => b.capacity_gap - a.capacity_gap || a.district.localeCompare(b.district));
    const shapes = data.mapFeatures.filter(matches);
    const metrics = [
      ["Districts", rows.length],
      ["Annual demand", rows.reduce((n, r) => n + r.estimated_annual_screening_demand, 0)],
      ["Capacity gap", rows.reduce((n, r) => n + r.capacity_gap, 0)],
      ["High or critical", rows.filter((r) => r.priority === "High" || r.priority === "Critical").length],
    ] as const;
    return { rows, shapes, box: shapes.length ? bounds(shapes) : "", metrics };
  }, [data, state, priority]);
  const pages = Math.ceil(rows.length / pageSize);
  const active = rows.find((r) => keyOf(r) === selected);
  const resetPage = () => {
    setPage(0);
    setSelected("");
  };
  const reset = () => {
    setState("");
    setPriority("");
    resetPage();
  };

  return (
    <div className="plan enter">
      <div className="filters">
        <label>
          State
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              resetPage();
            }}
          >
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              resetPage();
            }}
          >
            <option value="">All priorities</option>
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="link"
          onClick={reset}
          disabled={!state && !priority && !selected && !page}
        >
          <RotateCcw size={15} />
          Reset filters
        </button>
      </div>
      {rows.length === 0 ? (
        <div className="empty panel" role="status">
          <MapPinOff />
          <strong>No districts match these filters</strong>
          <p>Choose another priority or clear the filters to see all districts.</p>
          <button type="button" className="btn primary" onClick={reset}>
            Show all districts
          </button>
        </div>
      ) : (
        <>
          <dl className="metrics" aria-live="polite">
            {metrics.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{format(value)}</dd>
              </div>
            ))}
          </dl>
          <div className="plan-grid">
            <div className="panel district-map">
              <h3>Priority map</h3>
              <div className="legend">
                {priorities.map((p) => (
                  <span key={p}>
                    <i className={p} />
                    {p}
                  </span>
                ))}
              </div>
              {shapes.length ? (
                <svg
                  preserveAspectRatio="xMidYMid meet"
                  viewBox={box}
                  role="img"
                  aria-label={(state || "India") + " priority map. Select districts using the table."}
                >
                  {shapes.map((shape) => (
                    <path
                      key={shape.id}
                      d={shape.path}
                      className={shape.priority + (keyOf(shape) === selected ? " picked" : "")}
                      vectorEffect="non-scaling-stroke"
                      onClick={() => {
                        const idx = rows.findIndex((row) => keyOf(row) === keyOf(shape));
                        if (idx !== -1) {
                          setSelected(keyOf(shape));
                          setPage(Math.floor(idx / pageSize));
                        }
                      }}
                    >
                      <title>
                        {shape.district}, {shape.state} · {shape.priority} priority · Gap{" "}
                        {format(shape.capacityGap)}
                      </title>
                    </path>
                  ))}
                </svg>
              ) : (
                <div className="empty">
                  <MapPinOff />
                  <p>No boundaries match. The table still shows district estimates.</p>
                </div>
              )}
              <p aria-live="polite">
                {active
                  ? active.district +
                    " · " +
                    active.priority +
                    " · Gap " +
                    format(active.capacity_gap) +
                    (shapes.some((s) => keyOf(s) === selected) ? "" : " · Boundary unavailable")
                  : format(shapes.length) + " of " + format(rows.length) + " districts mapped"}
              </p>
            </div>
            <div className="panel records">
              <h3>Screening capacity</h3>
              <p>Select a district to locate it on the map.</p>
              <div
                className="scroll-table"
                tabIndex={0}
                role="region"
                aria-label="Scrollable district estimates"
              >
                <table>
                  <thead>
                    <tr>
                      <th>District &amp; state</th>
                      <th>Demand</th>
                      <th>Capacity</th>
                      <th>Gap</th>
                      <th>Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(page * pageSize, (page + 1) * pageSize).map((row) => (
                      <tr
                        key={row.district_code}
                        className={keyOf(row) === selected ? "picked" : undefined}
                        onClick={() => setSelected(keyOf(row))}
                      >
                        <th scope="row">
                          <button
                            type="button"
                            aria-pressed={keyOf(row) === selected}
                            onClick={() => setSelected(keyOf(row))}
                          >
                            {row.district}
                            <small>{row.state}</small>
                          </button>
                        </th>
                        <td>{format(row.estimated_annual_screening_demand)}</td>
                        <td>{format(row.estimated_screening_capacity)}</td>
                        <td>{format(row.capacity_gap)}</td>
                        <td>{row.priority}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pager">
                <button
                  type="button"
                  className="circle"
                  disabled={page === 0}
                  aria-label="Previous districts"
                  onClick={() => {
                    setPage(page - 1);
                    setSelected("");
                  }}
                >
                  <ArrowLeft size={16} />
                </button>
                <span aria-live="polite">
                  Page {page + 1} of {pages}
                </span>
                <button
                  type="button"
                  className="circle"
                  disabled={page + 1 >= pages}
                  aria-label="Next districts"
                  onClick={() => {
                    setPage(page + 1);
                    setSelected("");
                  }}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      <p className="caveat">
        Estimates use Census 2011 population data and may differ from actual service capacity.{" "}
        {data.coverage?.unmappedRecords ?? "Some"} districts lack boundaries and appear only in the table and
        totals.
      </p>
    </div>
  );
}
