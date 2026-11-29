import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-20">
      <p className="kicker text-muted">Admin</p>
      <h1 className="mt-4 font-serif text-6xl leading-none text-ink">
        Editor’s <span className="italic text-brand">desk</span>
      </h1>
      <p className="mt-4 text-ink-soft">Review, approve and edit yearbook pages.</p>
      <LoginForm />
    </div>
  );
}
