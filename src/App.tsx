import { Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Layout } from "./components/layout/Layout";
import { tabs } from "./lib/tabs";

function PageFallback() {
  return (
    <div className="flex h-full items-center justify-center text-[var(--text-tertiary)]">
      <Loader2 size={22} className="animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {tabs.map((t) => {
            const C = t.component;
            return <Route key={t.id} path={t.path} element={<C />} />;
          })}
        </Routes>
      </Suspense>
    </Layout>
  );
}
