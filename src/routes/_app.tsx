import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";

// Every page under src/routes/_app/ renders inside Layout, which sends signed-out
// visitors (outside the demo) to /auth.
export const Route = createFileRoute("/_app")({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
