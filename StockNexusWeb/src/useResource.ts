import { useEffect, useState } from "react";
import { messagesFor } from "./api/apiRequest";

type Loader<T> = (signal: AbortSignal) => Promise<T>;

export function useResource<T>(load: Loader<T>) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: Loader<T>;
    revision: number;
    data?: T;
    errors?: string[];
  }>();

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ load, revision, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ load, revision, errors: messagesFor(error) });
      },
    );
    return () => controller.abort();
  }, [load, revision]);

  const current = result?.load === load ? result : undefined;
  return {
    data: current?.data,
    errors: current?.revision === revision ? current?.errors : undefined,
    loading: current?.revision !== revision,
    refresh: () => setRevision((value) => value + 1),
  };
}
