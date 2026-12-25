"use client";

import dynamic from "next/dynamic";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowRight, CircleAlert, FileImage, LockKeyhole, ScanEye, Upload, X } from "lucide-react";
import { normalizeScreeningResponse, type ScreeningResult } from "../lib/screening-api";
import ScanImage from "./scan-image";

const predict = process.env.NEXT_PUBLIC_RETINASCOPE_PREDICT_URL?.trim().replace(/\/+$/, "") || "";
const field = process.env.NEXT_PUBLIC_RETINASCOPE_FILE_FIELD?.trim() || "file";
const dual = predict.endsWith("/api/predict") ? predict + "/dual" : "";

type Photo = { file: File; url: string };
type Slot = "single" | "right" | "left";
type Photos = Partial<Record<Slot, Photo>>;
type Eye = { name: string; value: ScreeningResult; photo: Photo };
export type Output =
  | { type: "single"; eyes: [Eye] }
  | { type: "both"; eyes: [Eye, Eye]; difference: number; higher: string }
  | { type: "demo" };
type State = Output | { type: "pending"; count: number } | null;

function Placeholder() {
  return (
    <div role="status" className="placeholder">
      <span className="sr">Preparing results…</span>
      <div className="sk-lines">
        <i className="sk" />
        <i className="sk" />
        <i className="sk" />
      </div>
    </div>
  );
}

const Results = dynamic(() => import("./results"), { loading: Placeholder });

async function analyse(photos: Photos, both: boolean, signal: AbortSignal): Promise<Output> {
  const body = new FormData();
  if (both && photos.right && photos.left) {
    body.append("right_file", photos.right.file);
    body.append("left_file", photos.left.file);
  } else if (!both && photos.single) {
    body.append(field, photos.single.file);
  } else throw new Error("Choose the missing image and try again.");

  const response = await fetch(both ? dual : predict, { method: "POST", signal, body });
  if (!response.ok) {
    if ([400, 413, 422].includes(response.status))
      throw new Error("The service couldn’t read that upload. Choose a valid JPG or PNG up to 20 MB.");
    throw new Error("The screening service is unavailable. Your images are still here. Please retry.");
  }
  const data = await response.json();
  if (!both && photos.single) {
    return {
      type: "single",
      eyes: [{ name: "Single eye", photo: photos.single, value: normalizeScreeningResponse(data) }],
    };
  }
  if (!photos.right || !photos.left || !data?.right_eye || !data?.left_eye) {
    throw new Error("The response was missing an eye. Run the screening again.");
  }
  const right = normalizeScreeningResponse(data.right_eye);
  const left = normalizeScreeningResponse(data.left_eye);
  return {
    type: "both",
    eyes: [
      { name: "Right eye", photo: photos.right, value: right },
      { name: "Left eye", photo: photos.left, value: left },
    ],
    difference: Math.abs(right.grade - left.grade),
    higher: right.grade === left.grade ? "Same grade" : right.grade > left.grade ? "Right eye" : "Left eye",
  };
}

function UploadSlot({
  slot,
  photo,
  onPick,
  onRemove,
}: {
  slot: Slot;
  photo?: Photo;
  onPick: (file: File) => void;
  onRemove: (reason?: string) => void;
}) {
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const label = slot === "single" ? "image" : slot + " eye";
  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  return (
    <div
      className={"slot" + (drag ? " dragging" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const file = e.dataTransfer.files[0];
        if (file) onPick(file);
      }}
    >
      <input
        hidden
        ref={input}
        aria-label={"Upload " + label}
        type="file"
        accept="image/jpeg,image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
      {photo ? (
        <>
          <div className="preview">
            <ScanImage
              key={photo.url}
              src={photo.url}
              alt={"Selected " + label + " preview"}
              onFailure={() => onRemove("The image could not be opened. Choose a different JPG or PNG.")}
            />
            {slot !== "single" && <span className="eye-label">{label}</span>}
          </div>
          <div className="file-row">
            <FileImage size={18} />
            <button
              className="replace"
              title={photo.file.name}
              type="button"
              onClick={() => input.current?.click()}
            >
              <strong>{photo.file.name}</strong>
              <small>{(photo.file.size / 1048576).toFixed(2)} MB · Replace</small>
            </button>
            <button
              className="circle"
              type="button"
              onClick={() => onRemove()}
              aria-label={"Remove " + label}
            >
              <X size={17} />
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="choose" onClick={() => input.current?.click()}>
          <Upload size={28} strokeWidth={1.5} />
          <strong>
            {slot === "single" ? "Drop a fundus image here" : slot === "right" ? "Right eye" : "Left eye"}
          </strong>
          <span>Choose {label}</span>
          <small>JPG or PNG · Up to 20 MB</small>
        </button>
      )}
    </div>
  );
}

function Session({ both }: { both: boolean }) {
  const [photos, setPhotos] = useState<Photos>({});
  const [confirmed, setConfirmed] = useState<Output | null>(null);
  const [view, submit] = useOptimistic<State, number>(confirmed, (_, count) => ({ type: "pending", count }));
  const [, transition] = useTransition();
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const ready = both ? !!(photos.right && photos.left) : !!photos.single;
  const connected = Boolean(both ? dual : predict);
  const pending = view?.type === "pending";
  const slots: Slot[] = both ? ["right", "left"] : ["single"];

  useEffect(() => () => request.current?.abort(), []);

  function cancel() {
    request.current?.abort();
    request.current = null;
  }

  function update(slot: Slot, file?: File, reason = "") {
    if (
      file &&
      (!["image/jpeg", "image/png"].includes(file.type) || !/\.(png|jpe?g)$/i.test(file.name) || !file.size)
    ) {
      setError("Choose a non-empty JPG or PNG image.");
      return;
    }
    if (file && file.size > 20 * 1024 * 1024) {
      setError("Choose an image no larger than 20 MB.");
      return;
    }
    cancel();
    setConfirmed(null);
    setError(reason);
    const next = file ? { file, url: URL.createObjectURL(file) } : undefined;
    setPhotos((old) => ({ ...old, [slot]: next }));
  }

  function run() {
    if (!ready || !connected || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setError("");
    // Show the submitted case immediately. Failed or cancelled transitions
    // restore the last confirmed view, never an estimated clinical grade.
    transition(async () => {
      submit(slots.length);
      const timer = window.setTimeout(() => {
        if (controller === request.current) {
          setError("The request timed out. Your images are still selected. Try again.");
          cancel();
        }
      }, 90000);
      try {
        const output = await analyse(photos, both, controller.signal);
        if (request.current === controller) setConfirmed(output);
      } catch (cause) {
        if (controller.signal.aborted) return;
        const message =
          cause instanceof Error && !(cause instanceof TypeError || cause instanceof SyntaxError)
            ? cause.message
            : "Unable to finish screening. Check your connection and retry.";
        setError(confirmed ? message + " The previous result is still shown." : message);
      } finally {
        window.clearTimeout(timer);
        if (request.current === controller) request.current = null;
      }
    });
  }

  const hint = !connected
    ? both
      ? "Live analysis is offline. Switch to Single eye to try the sample."
      : "Live analysis is offline. You can still explore a sample report."
    : ready
      ? "Run analysis to see the grade and model explanation."
      : !both
        ? "Choose a fundus image or explore the sample without uploading a file."
        : photos.right
          ? "Add the left-eye image to complete the pair."
          : photos.left
            ? "Add the right-eye image to complete the pair."
            : "Select a photograph for each eye to compare both grades.";

  return (
    <>
      <div className="workspace-grid">
        <div className="panel intake">
          <h3>{both ? "Upload both images" : "Upload a fundus image"}</h3>
          <div className={both ? "slots dual" : "slots"}>
            {slots.map((slot) => (
              <UploadSlot
                key={slot}
                slot={slot}
                photo={photos[slot]}
                onPick={(file) => update(slot, file)}
                onRemove={(reason) => update(slot, undefined, reason)}
              />
            ))}
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              onClick={run}
              disabled={!ready || !connected || pending}
            >
              {pending ? "Analysing…" : error && ready ? "Try again" : "Run analysis"}
              <ArrowRight size={17} />
            </button>
            {!both && (
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() => {
                  setError("");
                  setConfirmed({ type: "demo" });
                }}
              >
                Try a sample
              </button>
            )}
          </div>
          <p className="helper">
            <LockKeyhole size={15} />
            Use de-identified images only. Live analysis sends them to the screening service.
          </p>
          {error && (
            <p className="alert" role="alert">
              <CircleAlert size={17} />
              {error}
            </p>
          )}
        </div>
        <div className="panel overview" aria-busy={pending} aria-live="polite">
          <h3>Screening results</h3>
          {!view ? (
            <div className="empty enter">
              <ScanEye size={38} strokeWidth={1.25} />
              <strong>
                {!connected ? "Explore the demo" : ready ? "Ready for screening" : "No results yet"}
              </strong>
              <p>{hint}</p>
            </div>
          ) : view.type === "pending" ? (
            <div className="pending enter" role="status">
              <strong>{view.count === 1 ? "Screening one eye…" : "Screening both eyes…"}</strong>
              <p>Waiting for the model response.</p>
              <div className="sk-lines" aria-hidden="true">
                <i className="sk" />
                <i className="sk" />
                <i className="sk" />
              </div>
              <button className="link" type="button" onClick={cancel}>
                Cancel request
              </button>
            </div>
          ) : (
            <div className="summary enter">
              {view.type === "demo" ? (
                <>
                  <strong>Sample only · Grade 2</strong>
                  <p>This example uses fixed values. It is unrelated to any image you select.</p>
                </>
              ) : (
                <>
                  {view.eyes.map(({ name, value }) => (
                    <div key={name}>
                      <span>{name}</span>
                      <strong>
                        Grade {value.grade} · {value.label}
                      </strong>
                    </div>
                  ))}
                  <p>These research results require professional review.</p>
                </>
              )}
              <a className="link" href="#results-panel">
                Review details <ArrowRight size={17} />
              </a>
            </div>
          )}
        </div>
      </div>
      {confirmed && (
        <div id="results-panel" inert={pending} aria-busy={pending}>
          <Results
            output={confirmed}
            predictUrl={predict}
            onReset={() => {
              cancel();
              setConfirmed(null);
              setPhotos({});
              setError("");
              document.getElementById("workspace")?.focus({ preventScroll: true });
              document.getElementById("workspace")?.scrollIntoView();
            }}
          />
        </div>
      )}
    </>
  );
}

export default function Workspace() {
  const [both, setBoth] = useState(false);
  return (
    <section id="workspace" className="wrap block" aria-labelledby="workspace-title" tabIndex={-1}>
      <div className="section-bar">
        <h2 id="workspace-title">
          Screening <em>workspace</em>
        </h2>
        <div className="switch" role="group" aria-label="Screening mode">
          <button type="button" aria-pressed={!both} onClick={() => setBoth(false)}>
            Single eye
          </button>
          <button type="button" aria-pressed={both} onClick={() => setBoth(true)}>
            Both eyes
          </button>
        </div>
      </div>
      <Session key={both ? "both" : "single"} both={both} />
    </section>
  );
}
