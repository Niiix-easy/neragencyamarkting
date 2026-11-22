import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Briefcase, DollarSign, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ner/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NER AGENCY OS — Marketing. Intelligence. Growth." },
      { name: "description", content: "Sistema operacional da NER Agency: CRM, pipeline, propostas, contratos, financeiro e portal do cliente em um só lugar." },
      { property: "og:title", content: "NER AGENCY OS" },
      { property: "og:description", content: "CRM, financeiro, operação e inteligência da NER Agency em um só sistema." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Briefcase, t: "NER Business", d: "CRM, pipeline comercial, propostas e contratos." },
  { icon: DollarSign, t: "Financeiro & P&L", d: "Recebíveis, pagáveis, comissões e resultado." },
  { icon: BarChart3, t: "Intelligence", d: "Dashboard executivo com MRR, pipeline e conversão." },
  { icon: ShieldCheck, t: "Multi-tenant + RBAC", d: "Cada organização e cliente vê só o que é seu." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background bg-hero">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <Button asChild variant="outline"><Link to="/auth">Entrar</Link></Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 md:pt-28">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">Marketing · Intelligence · Growth</p>
        <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-[1.05] md:text-7xl">
          O sistema operacional da <span className="text-gradient">NER Agency</span>.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Comercial, financeiro, operação e clientes conectados — com isolamento por organização e permissões por perfil.
        </p>
        <div className="mt-10 flex gap-3">
          <Button asChild variant="brand" size="lg"><Link to="/dashboard">Acessar o painel <ArrowRight /></Link></Button>
        </div>
        <div className="mt-24 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.t} className="rounded-xl border bg-card/60 p-5 backdrop-blur">
              <f.icon className="size-5 text-primary" />
              <h3 className="mt-4 font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

