"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { installDemoFetchInterceptor } from "@/lib/demo-fetch";

installDemoFetchInterceptor();

export function Providers({ children }: { children: ReactNode }) {
  installDemoFetchInterceptor();
  return <SessionProvider>{children}</SessionProvider>;
}
