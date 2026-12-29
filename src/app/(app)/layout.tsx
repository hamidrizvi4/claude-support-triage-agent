import styles from "./shell.module.css";
import { Sidebar } from "@/components/Sidebar";
import { resolveModel } from "@/lib/model";

/** Stands in for SF on non-Apple devices. Apple devices never use it. */
const INTER =
  "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap";

/**
 * The working app (review queue + dashboard) lives in this route group so it
 * keeps the fixed sidebar shell, while the marketing page at `/` renders
 * full-bleed without it.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <link rel="stylesheet" href={INTER} precedence="default" />
      <Sidebar model={resolveModel()} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
