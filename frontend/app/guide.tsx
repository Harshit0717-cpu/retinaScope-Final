"use client";

import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { grades } from "./grades";

const steps = [
  [
    "Choose a fundus photograph",
    "Use a clear, evenly lit image that shows the retinal field. Remove identifying details. For two eyes, place each image in its labelled slot.",
  ],
  [
    "Review the model grade",
    "The EfficientNet-B0 model compares five grades of diabetic retinopathy. The confidence score describes the model output and does not give your risk of disease.",
  ],
  [
    "Inspect the heatmap",
    "Grad-CAM highlights regions that influenced the prediction. Review the heatmap alongside the original image. A highlight alone cannot establish a lesion.",
  ],
  [
    "Plan screening resources",
    "Explore district estimates separately from individual screenings. Filter by state and priority to compare estimated demand with available capacity.",
  ],
];

export default function Guide() {
  const [active, setActive] = useState(0);
  const grade = grades[active];
  return (
    <>
      <section id="workflow" className="wrap block split" aria-labelledby="how-title">
        <div>
          <h2 id="how-title">
            How it <em>works</em>
          </h2>
          <Link className="link" href="/methodology">
            Research methodology <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="steps">
          {steps.map(([title, copy], index) => (
            <details key={title} open={index === 0}>
              <summary>
                {title}
                <Plus size={21} />
              </summary>
              <p>{copy}</p>
            </details>
          ))}
        </div>
      </section>
      <section id="grading" className="wrap block" aria-labelledby="grade-title">
        <h2 id="grade-title">
          Diabetic retinopathy <em>grades</em>
        </h2>
        <p className="sub">
          Choose a grade to explore the five-stage framework. This reference is separate from your results.
        </p>
        <div className="grade-list" role="group" aria-label="Retinopathy severity">
          {grades.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={active === id} onClick={() => setActive(id)}>
              <span>Grade {id}</span>
              {name}
            </button>
          ))}
        </div>
        <article className="grade-info" aria-live="polite" aria-atomic="true">
          <div key={active} className="enter">
            <div>
              <h3>{grade.longName}</h3>
              <p>{grade.description}</p>
            </div>
            <div>
              <h4>Typical findings</h4>
              <p>{grade.signs}</p>
            </div>
            <div>
              <h4>Professional review</h4>
              <p>{grade.context}</p>
            </div>
          </div>
        </article>
      </section>
    </>
  );
}
