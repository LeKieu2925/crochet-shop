"use client";

import { Button, type ButtonProps } from "@mantine/core";
import Link from "next/link";
import { NavigationPending } from "./navigation-pending";

export function LinkButton({ href, children, ...props }: ButtonProps & { href: string }) {
  return <Button {...props} component={Link} href={href}>{children}<NavigationPending /></Button>;
}
