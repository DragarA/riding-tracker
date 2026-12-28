import Image from "next/image";
import type { ReactNode } from "react";
import meadow from "@/public/meadow.jpg";

export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth">
      <Image src={meadow} alt="" fill priority sizes="100vw" className="hero-photo" />
      <div className="card">
        <p className="logo">Stable Manager</p>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
