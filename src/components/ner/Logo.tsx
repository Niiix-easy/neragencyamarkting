export function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-xl bg-brand shadow-glow">
        <span className="font-display text-sm font-bold tracking-wider text-primary-foreground">NER</span>
      </div>
      <div className="leading-tight">
        <p className="font-display text-sm font-bold tracking-wide">NER AGENCY OS</p>
        <p className="text-[11px] text-muted-foreground">Digital Studio + RBAC</p>
      </div>
    </div>
  );
}
