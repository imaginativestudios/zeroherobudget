// Calls the app's own server endpoints (src/routes/api/*) with the signed-in
// user's token. The result has the same { data, error } shape the app used
// when these services ran as backend functions, so callers read it the same way.
import { supabase } from "@/integrations/supabase/client";

export class ApiInvokeError extends Error {
  readonly status: number;
  /** The failed response; read its JSON body for the server's message. */
  readonly context: Response;

  constructor(response: Response) {
    super("Edge Function returned a non-2xx status code");
    this.name = "ApiInvokeError";
    this.status = response.status;
    this.context = response;
  }
}

interface InvokeOptions {
  body?: unknown;
  headers?: Record<string, string>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches the untyped data callers already handle
export async function invokeApi<T = any>(
  name: string,
  options: InvokeOptions = {},
): Promise<{ data: T | null; error: Error | null }> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json", ...options.headers };
    if (!headers["Authorization"]) {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
    const response = await fetch(`/api/${name}`, {
      method: "POST",
      headers,
      body: JSON.stringify(options.body ?? {}),
    });
    if (!response.ok) return { data: null, error: new ApiInvokeError(response) };
    return { data: (await response.json()) as T, error: null };
  } catch (error) {
    return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
  }
}
