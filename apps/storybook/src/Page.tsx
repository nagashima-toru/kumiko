import type { ReactNode } from 'react';

export function Page({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <main className="kd-page">
      <h1 className="kd-title">{title}</h1>
      <p className="kd-lead">{lead}</p>
      {children}
    </main>
  );
}

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="kd-section">
      <h2 className="kd-heading">{title}</h2>
      {note ? <p className="kd-note">{note}</p> : null}
      {children}
    </section>
  );
}
