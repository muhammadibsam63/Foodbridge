export default function PageHeader({ title, description, eyebrow, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="eyebrow mb-2">
            <span className="h-1.5 w-6 rounded-full bg-gradient-to-r from-forest to-fresh" aria-hidden="true" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="break-words font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink sm:text-[32px]">
          {title}
        </h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap items-center gap-2.5">{children}</div> : null}
    </div>
  );
}
