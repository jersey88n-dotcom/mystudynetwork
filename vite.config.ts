import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
  vite: {
    optimizeDeps: {
      include: [
        "three",
        "three/addons/environments/RoomEnvironment.js",
        "framer-motion",
        "gsap",
        "gsap/ScrollTrigger",
        "lucide-react",
        "recharts",
        "date-fns",
        "sonner",
        "zod",
        "@tanstack/react-query",
        "@tanstack/react-router",
        "@supabase/supabase-js",
        "clsx",
        "tailwind-merge",
        "class-variance-authority",
        "cmdk",
      ],
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
      allowedHosts: true,
    },
  },
});
