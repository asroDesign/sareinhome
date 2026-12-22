"use client";

import type { ReactNode } from "react";
import AppShell, { type ShellNavItem } from "@/components/AppShell";
import type { IconProps } from "@/components/Icon";

export type NavLink = {
  href: string;
  label: string;
  icon: IconProps["name"];
};

export default function PanelShell({
  user, title, links, children,
}: {
  user: { name: string; phone: string; role: string; avatarUrl: string | null };
  title: string;
  /** Legacy gradient accent — panels now use the shared dark sidebar. */
  accent?: string;
  links: NavLink[];
  children: ReactNode;
}) {
  const groups: { title?: string; items: ShellNavItem[] }[] = [
    { items: links.map((l) => ({ href: l.href, label: l.label, icon: l.icon })) },
  ];
  return (
    <AppShell user={user} title={title} groups={groups}>
      {children}
    </AppShell>
  );
}
