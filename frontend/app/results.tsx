"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { Output } from "./workspace";
import type { ScreeningResult } from "../lib/screening-api";
import { grades } from "./grades";
import ScanImage from "./scan-image";
import ReportDownload from "./report-download";

const example: ScreeningResult = {
  grade: 2,
  label: "Moderate",
  confidence: 68,
  probabilities: [6, 12, 68, 9, 5],
  heatmap: null,
  warning: null,
  inferenceMs: null,
};

function GradeSummary({ value }: { value: ScreeningResult }) {
  const grade = grades[value.grade];
  return (
    <>
      <div className="classification">
        <div>
          <h4>
            Grade {grade.id} · {value.label}
          </h4>
          <p>{grade.longName}</p>
        </div>
        <div>
          <small>Confidence</small>
          <strong>{value.confidence === null ? "Unavailable" : value.confidence + "%"}</strong>
        </div>
      </div>
      {value.inferenceMs !== null && <small>Inference time {value.inferenceMs} ms</small>}
      {value.warning && <p className="alert">{value.warning}</p>}
      {value.probabilities ? (
        <ul className="scores" aria-label="Class scores">
          {value.probabilities.map((score, index) => (
            <li key={index} className={index === value.grade ? "predicted" : ""}>
              <span>{grades[index].name}</span>
              <span className="track">
                <i style={{ transform: "scaleX(" + score / 100 + ")" }} />
              </span>
              <span>{Number(score.toFixed(2))}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="alert">Only the grade was returned. Individual class scores are unavailable.</p>
      )}
      <p className="context">
        {grade.description} {grade.context}
      </p>
    </>
  );
}

export default function Results({
  output,
  predictUrl,
  onReset,
}: {
  output: Output;
  predictUrl: string;
  onReset: () => void;
}) {
  const [opacity, setOpacity] = useState(100);
  return (
    <section className="enter details-panel" aria-label="Screening details">
      <div className="section-bar">
        <h3>
          {output.type === "demo"
            ? "Illustrative sample"
            : output.type === "both"
              ? "Eye comparison"
              : "Screening details"}
        </h3>
        <button className="link" type="button" onClick={onReset}>
          <RefreshCw size={15} />
          Start over
        </button>
      </div>
      {output.type === "demo" ? (
        <div className="panel sample-panel">
          <div>
            <h3>Example class scores</h3>
            <p>
              These numbers illustrate the results layout. No uploaded image was analysed. A live screening
              can also include a Grad-CAM heatmap and a downloadable PDF.
            </p>
          </div>
          <div>
            <GradeSummary value={example} />
          </div>
        </div>
      ) : (
        <>
          {output.type === "both" && (
            <p className="sub">
              Grade difference · {output.difference} &nbsp; / &nbsp;
              {output.difference ? "Higher grade · " + output.higher : "Both eyes returned the same grade"}
            </p>
          )}
          <div className={"results " + output.type}>
            {output.eyes.map(({ photo, value, name }) => (
              <article key={name} className="panel eye-result">
                <h3>{name}</h3>
                <div className="eye-body">
                  <div className="eye-visual">
                    <div className="pair">
                      <figure>
                        <figcaption>Original</figcaption>
                        <div>
                          <ScanImage src={photo.url} alt={name + " original fundus photograph"} />
                        </div>
                      </figure>
                      <figure>
                        <figcaption>Grad-CAM</figcaption>
                        <div>
                          {value.heatmap ? (
                            <ScanImage
                              key={value.heatmap}
                              src={value.heatmap}
                              alt={name + " Grad-CAM overlay"}
                              opacity={opacity / 100}
                            />
                          ) : (
                            <p>The service returned no heatmap for this eye.</p>
                          )}
                        </div>
                      </figure>
                    </div>
                    {value.heatmap && (
                      <label className="opacity">
                        {output.type === "both" ? "Both overlays" : "Overlay opacity"}
                        <input
                          type="range"
                          aria-label={name + " heatmap opacity"}
                          min="0"
                          max="100"
                          value={opacity}
                          onChange={(e) => setOpacity(Number(e.target.value))}
                        />
                        <span>{opacity}%</span>
                      </label>
                    )}
                  </div>
                  <div>
                    <GradeSummary value={value} />
                  </div>
                </div>
              </article>
            ))}
          </div>
          <p className="caveat">
            Grad-CAM shows model attention. It cannot confirm lesions. These results require review by a
            qualified eye-care professional.
          </p>
          {output.type === "single" ? (
            <ReportDownload mode="single" predictUrl={predictUrl} file={output.eyes[0].photo.file} />
          ) : (
            <ReportDownload
              mode="both"
              predictUrl={predictUrl}
              rightFile={output.eyes[0].photo.file}
              leftFile={output.eyes[1].photo.file}
            />
          )}
        </>
      )}
    </section>
  );
}
