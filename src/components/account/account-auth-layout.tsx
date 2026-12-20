import type { ReactNode } from "react";
import Image from "next/image";
import styles from "@/app/account/account.module.css";

export function AccountAuthLayout({ title, description, children }: {
  title?: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <section
        className={styles.authLayout}
        aria-label={title ? undefined : "Đăng ký tài khoản"}
        aria-labelledby={title ? "account-auth-title" : undefined}
      >
        <div className={styles.authArtwork}>
          <Image src="/images/yarn-studio.jpg" alt="" fill sizes="(min-width: 48rem) 40vw, 1px" />
        </div>
        <div className={styles.authContent}>
          {title ? <h1 id="account-auth-title" className={styles.heading}>{title}</h1> : null}
          <p className={styles.description}>{description}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
