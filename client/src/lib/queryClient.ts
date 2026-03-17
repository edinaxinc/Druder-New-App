import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { enqueueMutation } from "./offline-queue";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

function queuedResponse(): Response {
  return new Response(JSON.stringify({ queued: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  if (!navigator.onLine) {
    if (MUTATING_METHODS.has(method.toUpperCase())) {
      try {
        await enqueueMutation(method, url, data);
        window.dispatchEvent(new CustomEvent("druder:offline-queued"));
      } catch {
        // IndexedDB unavailable — continue
      }
      return queuedResponse();
    }
    throw new Error("You're offline — please reconnect to continue.");
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });
  } catch (networkErr) {
    if (MUTATING_METHODS.has(method.toUpperCase())) {
      try {
        await enqueueMutation(method, url, data);
        window.dispatchEvent(new CustomEvent("druder:offline-queued"));
      } catch {
        // IndexedDB unavailable — surface original network error
      }
      return queuedResponse();
    }
    throw networkErr;
  }

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
