import { Anchor, Group, Stack, Text, Title } from "@mantine/core";
import styles from "./home-page.module.css";

type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
};

export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <Group className={styles.sectionHeading} align="end" justify="space-between" wrap="wrap">
      <Stack gap={8}>
        <Text className={styles.sectionEyebrow}>{eyebrow}</Text>
        <Title order={2} className={styles.sectionTitle}>{title}</Title>
        <Text className={styles.sectionDescription}>{description}</Text>
      </Stack>
      {action ? (
        <Anchor component="a" href={action.href} className={styles.sectionAction}>
          {action.label}<span aria-hidden="true"> ↗</span>
        </Anchor>
      ) : null}
    </Group>
  );
}
