import { Toaster as SonnerToaster } from "sonner";

/** Pre-configured warm dark toast notifications aligned with Obsidian/Bronze tokens. */
export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#1b1916",
          border: "1px solid rgba(237, 233, 224, 0.14)",
          color: "#ede9e0",
          fontFamily: "var(--font-sans)",
          fontSize: "13px",
        },
      }}
    />
  );
}
