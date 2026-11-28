import Link from "next/link";
import { Group, Title } from "@mantine/core";
import styles from "./home-page.module.css";

type SectionHeadingProps = {
  title: string;
  action?: { label: string; href: string };
};

export function SectionHeading({ title, action }: SectionHeadingProps) {
  return (
    <Group className={styles.sectionHeading} align="center" justify="space-between" wrap="wrap">
      <Title order={2} className={styles.sectionTitle}>{title}</Title>
      {action ? (
        <Link href={action.href} className={styles.sectionAction}>
          {action.label}
        </Link>
      ) : null}
    </Group>
  );
}
