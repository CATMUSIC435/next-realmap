/**
 * Lightweight typed HTTP client for client-side fetches (and TanStack Query fetchers).
 * Checks `res.ok`, enforces optional timeout via AbortSignal, and throws `HttpError`.
 */
export class HttpError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string, message?: string) {
    super(message || `HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.url = url;
  }
}

export interface FetchJsonOptions extends RequestInit {
  timeoutMs?: number;
}

function buildCombinedSignal(
  callerSignal?: AbortSignal | null,
  timeoutMs?: number
): { signal?: AbortSignal; cleanup: () => void } {
  if (!timeoutMs || timeoutMs <= 0) {
    return { signal: callerSignal ?? undefined, cleanup: () => {} };
  }

  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    if (callerSignal && typeof AbortSignal.any === "function") {
      return { signal: AbortSignal.any([callerSignal, timeoutSignal]), cleanup: () => {} };
    }
    if (!callerSignal) {
      return { signal: timeoutSignal, cleanup: () => {} };
    }
  }

  const controller = new AbortController();
  const onAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(callerSignal.reason);
    } else {
      callerSignal.addEventListener("abort", onAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "AbortError")), timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", onAbort);
    },
  };
}

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const { timeoutMs = 12_000, signal: callerSignal, headers, ...rest } = options;
  const { signal, cleanup } = buildCombinedSignal(callerSignal, timeoutMs);

  try {
    const res = await fetch(url, {
      ...rest,
      signal,
      headers: {
        Accept: "application/json",
        ...headers,
      },
    });

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { error?: string; message?: string };
        if (body?.error) detail = body.error;
        else if (body?.message) detail = body.message;
      } catch {
        // Ignore non-JSON error body
      }
      throw new HttpError(res.status, url, detail);
    }

    return (await res.json()) as T;
  } finally {
    cleanup();
  }
}
