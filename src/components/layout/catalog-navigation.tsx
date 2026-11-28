"use client";

import { createContext, useContext, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const CatalogNavigation = createContext<{
  pending: boolean;
  navigate: (href: string) => void;
  refresh: () => void;
} | null>(null);

export function CatalogNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <CatalogNavigation.Provider value={{
    pending,
    navigate: (href) => startTransition(() => router.push(href, { scroll: false })),
    refresh: () => startTransition(() => router.refresh()),
  }}>{children}</CatalogNavigation.Provider>;
}

export function CatalogUpdateStatus() {
  const pending = useContext(CatalogNavigation)?.pending;
  return <span role="status">{pending ? "Đang cập nhật…" : null}</span>;
}

export function CatalogFilterForm({ action, className, children }: {
  action: string;
  className: string;
  children: ReactNode;
}) {
  const navigation = useContext(CatalogNavigation);
  function submit(event: FormEvent<HTMLFormElement>) {
    if (!navigation) return;
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim()) params.append(key, value.trim());
    }
    navigation.navigate(params.size ? `${action}?${params}` : action);
  }

  return <form action={action} method="get" className={className} onSubmit={submit}>{children}</form>;
}

export function CatalogUpdateLink({ href, children }: { href: string; children: ReactNode }) {
  const navigation = useContext(CatalogNavigation);
  return <Link href={href} onNavigate={navigation ? (event) => {
    event.preventDefault();
    navigation.navigate(href);
  } : undefined}>{children}</Link>;
}

export function RetryDataButton() {
  const navigation = useContext(CatalogNavigation);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button type="button" disabled={pending || navigation?.pending} onClick={() => {
    if (navigation) navigation.refresh();
    else startTransition(() => router.refresh());
  }}>{pending ? "Đang cập nhật…" : "Thử lại"}</button>;
}
