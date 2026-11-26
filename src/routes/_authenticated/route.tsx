import { useEffect } from "react";
import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";

import { AppShell } from "@/components/app/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { useStudyScene, type CameraPreset } from "@/components/3d/StudySceneContext";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedLayout,
});

const PATH_TO_PRESET: Record<string, CameraPreset> = {
  "/dashboard": "overview",
  "/documents": "shelf",
  "/programming": "coding",
  "/aptitude": "notes",
  "/videos": "media",
};

function AuthenticatedLayout() {
  const { user } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { setRoutePreset } = useStudyScene();

  useEffect(() => {
    setRoutePreset(PATH_TO_PRESET[pathname] ?? "overview");
  }, [pathname, setRoutePreset]);

  return (
    <AppShell email={user.email ?? ""}>
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
        <Outlet />
      </motion.div>
    </AppShell>
  );
}
