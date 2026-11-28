import type { ReactNode } from "react";
import Image from "next/image";
import styles from "@/app/account/account.module.css";

export function AccountAuthLayout({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <section className={styles.authLayout} aria-labelledby="account-auth-title">
        <div className={styles.authArtwork}>
          <Image src="/images/yarn-studio.jpg" alt="" fill sizes="(min-width: 48rem) 40vw, 1px" />
        </div>
        <div className={styles.authContent}>
          <h1 id="account-auth-title" className={styles.heading}>{title}</h1>
          <p className={styles.description}>{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
