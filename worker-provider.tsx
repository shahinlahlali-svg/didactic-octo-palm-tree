"use client";

import { createContext, useContext, type ReactNode } from "react";

import { useWorkerStatus, type ApiDataState } from "@/lib/hooks";
import type { WorkerStatus } from "@/lib/types";

const WorkerContext = createContext<ApiDataState<WorkerStatus> | null>(null);

export function WorkerStatusProvider({ children }: { children: ReactNode }) {
  const state = useWorkerStatus(8000);
  return <WorkerContext.Provider value={state}>{children}</WorkerContext.Provider>;
}

export function useWorker(): ApiDataState<WorkerStatus> | null {
  return useContext(WorkerContext);
}
