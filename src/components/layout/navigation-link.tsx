"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavigationPending } from "./navigation-pending";

export function NavigationLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const current = pathname === href;
  const section = href !== "/" && href !== "/admin" && pathname.startsWith(`${href}/`);
  return <Link href={href} aria-current={current ? "page" : section ? "location" : undefined}>{children}<NavigationPending /></Link>;
}
