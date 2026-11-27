"use client";

import { handleDemoApiRequest, isDemoMode } from "@/lib/demo-store";

let installed = false;

export function installDemoFetchInterceptor(): void {
  if (typeof window === "undefined" || installed) return;
  installed = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (isDemoMode()) {
      const url = typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
      const demoResponse = handleDemoApiRequest(url, init);
      if (demoResponse) {
        return demoResponse;
      }
    }
    return originalFetch(input, init);
  };
}
