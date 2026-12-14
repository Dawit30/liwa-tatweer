import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthView } from "@/components/views/AuthView";

export const metadata: Metadata = { title: "Sign in" };

export default function AuthPage() {
  // useSearchParams needs a Suspense boundary for static rendering.
  return (
    <Suspense>
      <AuthView />
    </Suspense>
  );
}
