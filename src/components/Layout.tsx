import type { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full flex flex-col bg-page">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn-primary">
        跳到主要内容
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-16">
        <div className="container-page portal-content">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
