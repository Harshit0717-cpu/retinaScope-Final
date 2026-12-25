"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { MapPinOff } from "lucide-react";
import type { Asset } from "./districts";

function Skeleton() {
  return (
    <div className="plan-skeleton" role="status">
      <span className="sr">Loading district planning data…</span>
      <div className="sk" />
      <div className="sk" />
      <div className="sk" />
      <div className="sk" />
    </div>
  );
}

const Districts = dynamic(() => import("./districts"), { loading: Skeleton });

export default function Planning() {
  const section = useRef<HTMLElement>(null);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const load = async () => {
      const timer = window.setTimeout(() => controller.abort("timeout"), 25000);
      try {
        const response = await fetch("/data/district-planning.json", { signal });
        if (!response.ok) throw new Error();
        const data: Asset = await response.json();
        if (!Array.isArray(data?.records) || !Array.isArray(data?.mapFeatures)) throw new Error();
        if (!signal.aborted) {
          if (data.records.length) setAsset(data);
          else
            setFailure(
              "There are no district records in this dataset. Try again when the data has been updated.",
            );
        }
      } catch {
        if (!signal.aborted || signal.reason === "timeout") {
          setFailure("We couldn’t load the district data. Check your connection and try again.");
        }
      } finally {
        clearTimeout(timer);
      }
    };
    const element = section.current;
    let observer: IntersectionObserver | undefined;
    if (element && window.IntersectionObserver && !attempt) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            observer?.disconnect();
            void load();
          }
        },
        { rootMargin: "480px 0px" },
      );
      observer.observe(element);
    } else void load();
    return () => {
      observer?.disconnect();
      controller.abort();
    };
  }, [attempt]);

  return (
    <section id="planning" ref={section} className="wrap block" aria-labelledby="plan-title">
      <h2 id="plan-title">
        District <em>planning</em>
      </h2>
      <p className="sub">Compare estimated annual screening demand with capacity across India’s districts.</p>
      {asset ? (
        <Districts data={asset} />
      ) : failure ? (
        <div className="panel empty" role="alert">
          <MapPinOff />
          <p>{failure}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setFailure("");
              setAttempt((n) => n + 1);
            }}
          >
            Retry loading
          </button>
        </div>
      ) : (
        <Skeleton />
      )}
    </section>
  );
}
