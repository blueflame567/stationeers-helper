import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { rocketPlannerEnabled } from "./src/features.ts"

export default defineConfig({
  plugins: [react()],
  define: { __ROCKET_PLANNER__: JSON.stringify(rocketPlannerEnabled) },
})
