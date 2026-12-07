import type { Metadata } from "next";
import { SignUpForm } from "@/components/sign-up-form";

export const metadata: Metadata = {
  title: "Sign up",
};

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-16">
      <SignUpForm />
    </main>
  );
}
