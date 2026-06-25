import type { ReactNode } from "react";

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {title || action ? (
        <div className="card-header">
          {title ? <h2 className="card-title">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      <div className="card-body">{children}</div>
    </section>
  );
}
