import { LeaderboardPage } from "@/components/leaderboard/LeaderboardPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_layout/leaderboard")({
  validateSearch: (search: Record<string, unknown>) => ({
    testId: typeof search.testId === "string" ? search.testId : undefined,
  }),
  component: LeaderboardPage,
});
