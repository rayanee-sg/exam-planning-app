import { useEffect, useState } from "react";
import { getHealth } from "../services/api.js";

export default function Home() {
  const [health, setHealth] = useState({ state: "loading", data: null, error: null });

  useEffect(() => {
    let active = true;

    getHealth()
      .then((data) => {
        if (active) setHealth({ state: "success", data, error: null });
      })
      .catch((error) => {
        if (active) setHealth({ state: "error", data: null, error: error.message });
      });

    return () => {
      active = false;
    };
  }, []);

  const isConnected = health.state === "success" && health.data.status === "ok";
  const statusLabel =
    health.state === "loading"
      ? "Connecting"
      : health.state === "error"
        ? "Unavailable"
        : isConnected
          ? "Connected"
          : "Unexpected response";

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 sm:p-12">
        <div className="mb-10 flex size-14 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-lg shadow-indigo-200">
          M
        </div>
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
          Your workspace is ready
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Build something
          <span className="block text-slate-400">worth planning.</span>
        </h1>
        <p className="mt-5 max-w-lg text-base leading-7 text-slate-600">
          Your React frontend and Express backend are up and running. Start shaping
          your next idea right here.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <span
            aria-hidden="true"
            className={`size-2.5 rounded-full ${
              isConnected ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          <span className="text-sm font-medium text-slate-700">API {statusLabel}</span>
          <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
            React · Tailwind · Express
          </span>
        </div>
        <div
          aria-live="polite"
          className="mt-4 rounded-xl bg-slate-50 p-4 font-mono text-sm text-slate-700"
        >
          {health.state === "loading" && "Checking /api/health…"}
          {health.state === "success" && JSON.stringify(health.data)}
          {health.state === "error" && `Health check failed: ${health.error}`}
        </div>
      </section>
    </main>
  );
}
