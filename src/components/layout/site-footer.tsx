import Link from "next/link";
import { siteNavigation } from "@/constants/site-navigation";
import styles from "./site-footer.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.main}>
          <section className={styles.about} aria-labelledby="footer-about-title">
            <h2 id="footer-about-title">Crochet Shop</h2>
            <p>Góc nhỏ dành cho len sợi, đồ thủ công và những người yêu thích học móc len.</p>
          </section>

          <nav className={styles.footerNav} aria-label="Điều hướng cuối trang">
            <h2>Khám phá</h2>
            <ul>
              {siteNavigation.slice(1).map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <section className={styles.contact} aria-labelledby="footer-contact-title">
            <h2 id="footer-contact-title">Liên hệ</h2>
            <p>FB: Crochet Shop</p>
            <p>Gmail: crochetshop@gmail.com</p>
          </section>
        </div>

        <div className={styles.bottom}>
          <span>© {new Date().getFullYear()} Crochet Shop</span>
          <span>Được xây dựng dành cho cộng đồng yêu móc len.</span>
        </div>
      </div>
    </footer>
  );
}
