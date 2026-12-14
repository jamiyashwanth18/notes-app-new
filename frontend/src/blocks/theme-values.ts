import type { SlotTheme } from "./types";

export const slotTheme: SlotTheme = {
  AuthForm: {
    error: "text-xs text-red-600 font-[family-name:var(--brand-font-body)]",
    field: "flex flex-col gap-2",
    form: "flex flex-col gap-6",
    input:
      "h-12 px-3 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    label:
      "text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    link: "text-xs uppercase tracking-widest underline underline-offset-4 text-[var(--brand-fg)] hover:text-[var(--brand-fg-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    notice:
      "mt-6 p-4 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-xs leading-relaxed text-[var(--brand-fg-muted)]",
    root: "w-full max-w-md mx-auto my-12 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_0_var(--brand-primary)] p-10 font-[family-name:var(--brand-font-body)]",
    sso: "flex flex-col gap-3 pt-6 mt-6 border-t-[3px] border-dashed border-[var(--brand-primary)]",
    ssoButton:
      "h-12 px-6 bg-[var(--brand-surface)] text-[var(--brand-fg)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    submit:
      "h-12 px-6 bg-[var(--brand-primary)] text-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest hover:bg-[var(--brand-accent)] hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    title:
      "text-4xl leading-tight mb-8 text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
  },
  DataForm: {
    actions:
      "flex items-center justify-end gap-4 pt-6 border-t-[3px] border-[var(--brand-primary)]",
    checkbox:
      "h-5 w-5 shrink-0 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] accent-[var(--brand-accent)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    error: "text-xs text-red-600",
    field: "flex flex-col gap-2",
    input:
      "h-12 px-3 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    label:
      "text-xs uppercase tracking-widest text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    notice:
      "p-4 bg-[var(--brand-bg)] border-[3px] border-dashed border-[var(--brand-primary)] text-xs leading-relaxed text-[var(--brand-fg-muted)]",
    root: "w-full bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_0_var(--brand-primary)] p-10 flex flex-col gap-8 font-[family-name:var(--brand-font-body)]",
    select:
      "h-12 px-3 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    submit:
      "h-12 px-8 bg-[var(--brand-primary)] text-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest hover:bg-[var(--brand-accent)] hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    textarea:
      "min-h-32 p-3 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
  },
  DataList: {
    action:
      "h-10 px-4 bg-[var(--brand-surface)] text-[var(--brand-fg)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    badge:
      "inline-flex items-center px-2 py-1 bg-[var(--brand-accent)] text-[var(--brand-primary)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest",
    empty: "py-16 text-center text-xs uppercase tracking-widest text-[var(--brand-fg-muted)]",
    error: "p-6 border-[3px] border-red-600 text-sm text-red-600",
    image: "h-16 w-16 shrink-0 object-cover border-[3px] border-[var(--brand-primary)]",
    item: "flex items-center gap-5 py-6 hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-inset",
    itemMeta: "ml-auto text-xs uppercase tracking-widest tabular-nums text-[var(--brand-fg-muted)]",
    itemSubtitle: "text-sm text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)]",
    itemTitle:
      "text-xl leading-tight text-[var(--brand-fg)] font-[family-name:var(--brand-font-heading)]",
    list: "flex flex-col divide-y-[3px] divide-dashed divide-[var(--brand-primary)]",
    root: "w-full bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_0_var(--brand-primary)] p-8 font-[family-name:var(--brand-font-body)]",
    search:
      "w-full h-11 px-3 mb-8 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    skeleton: "h-16 w-full my-4 bg-[var(--brand-border)] animate-pulse",
  },
  DataTable: {
    cell: "px-4 py-4 align-middle tabular-nums text-[var(--brand-fg)]",
    empty: "px-4 py-16 text-center text-xs uppercase tracking-widest text-[var(--brand-fg-muted)]",
    error: "px-4 py-6 border-[3px] border-red-600 text-sm text-red-600",
    filter:
      "h-11 px-3 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    head: "border-b-[3px] border-[var(--brand-primary)]",
    headCell:
      "px-4 py-3 text-left text-xs uppercase tracking-widest text-[var(--brand-fg)] font-[family-name:var(--brand-font-body)]",
    pageButton:
      "h-10 min-w-10 px-3 bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest text-[var(--brand-fg)] tabular-nums hover:bg-[var(--brand-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    pagination:
      "flex items-center justify-between gap-4 pt-5 mt-5 border-t-[3px] border-[var(--brand-primary)] text-xs uppercase tracking-widest text-[var(--brand-fg-muted)]",
    root: "w-full bg-[var(--brand-surface)] border-[3px] border-[var(--brand-primary)] shadow-[6px_6px_0_0_var(--brand-primary)] p-6 font-[family-name:var(--brand-font-body)]",
    row: "border-b border-[var(--brand-border)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-inset",
    search:
      "flex-1 min-w-56 h-11 px-3 bg-[var(--brand-bg)] border-[3px] border-[var(--brand-primary)] text-sm text-[var(--brand-fg)] placeholder:text-[var(--brand-fg-muted)] font-[family-name:var(--brand-font-body)] hover:bg-[var(--brand-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
    skeleton: "h-5 w-full bg-[var(--brand-border)] animate-pulse",
    table: "w-full border-collapse text-sm font-[family-name:var(--brand-font-body)]",
    toolbar:
      "flex flex-wrap items-center gap-4 pb-5 mb-5 border-b-[3px] border-dashed border-[var(--brand-primary)]",
  },
};
