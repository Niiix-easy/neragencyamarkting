import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/ner/Logo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — NER AGENCY OS" },
      { name: "description", content: "Defina uma nova senha para sua conta NER AGENCY OS." },
      { property: "og:title", content: "Nova senha — NER AGENCY OS" },
      { property: "og:description", content: "Redefinição de senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Senha atualizada!");
    navigate({ to: "/dashboard", replace: true });
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-hero px-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-2xl border bg-card/80 p-8">
        <Logo />
        <h1 className="text-2xl font-bold">Criar nova senha</h1>
        <div className="space-y-1.5"><Label htmlFor="pw">Nova senha</Label><Input id="pw" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <Button type="submit" variant="brand" className="w-full" disabled={busy}>Salvar senha</Button>
      </form>
    </div>
  );
}
