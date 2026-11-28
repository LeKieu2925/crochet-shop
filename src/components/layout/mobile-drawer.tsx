"use client";

import { Button, Drawer } from "@mantine/core";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { CatalogUpdateStatus } from "./catalog-navigation";

function DrawerContent({ title, label, className, children }: {
  title: string;
  label: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const location = `${pathname}?${search.toString()}`;
  const [openedAt, setOpenedAt] = useState<string | null>(null);

  return <>
    <Button type="button" variant="default" className={className} aria-label={title} onClick={() => setOpenedAt(location)}>{label}</Button>
    <Drawer opened={openedAt === location} onClose={() => setOpenedAt(null)} title={title} size="min(100%, 24rem)" closeButtonProps={{ "aria-label": "Đóng" }}>
      <CatalogUpdateStatus />
      <div onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) setOpenedAt(null);
      }}>{children}</div>
    </Drawer>
  </>;
}

export function MobileDrawer(props: Parameters<typeof DrawerContent>[0]) {
  return <Suspense><DrawerContent {...props}/></Suspense>;
}
