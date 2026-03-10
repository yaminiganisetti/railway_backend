import { useMemo } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { Crown, Loader2, Medal, Trophy } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type LeaderboardEntry = {
  rank: number;
  user?: {
    _id?: string;
    name?: string;
    category?: string;
    targetExam?: string;
  };
  score: number;
  accuracy: number;
  timeTaken: number;
  completedAt: string;
};

type TestSummary = {
  _id: string;
  title: string;
  exam: string;
  totalQuestions: number;
  duration: number;
};

const BADGE_ICONS: Record<number, React.ReactNode> = {
  1: <Crown size={14} className="fill-yellow-400 text-yellow-500" />,
  2: <Medal size={14} className="fill-gray-300 text-gray-400" />,
  3: <Trophy size={14} className="fill-amber-600 text-amber-700" />,
};

export function LeaderboardPage() {
  const { testId } = useSearch({ from: "/_layout/leaderboard" });

  const testsQuery = useQuery({
    queryKey: ["leaderboard", "tests"],
    queryFn: () => api.get<{ tests: TestSummary[] }>("/tests?limit=100"),
  });

  const leaderboardQuery = useQuery({
    queryKey: ["leaderboard", testId],
    queryFn: () =>
      api.get<{ leaderboard: LeaderboardEntry[] }>(`/tests/${testId}/leaderboard?limit=50`),
    enabled: Boolean(testId),
  });

  const tests = testsQuery.data?.data.tests ?? [];
  const selectedTest = useMemo(
    () => tests.find((test) => test._id === testId),
    [testId, tests]
  );
  const leaderboard = leaderboardQuery.data?.data.leaderboard ?? [];
  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-5">
      <header>
        <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
          <Trophy size={20} className="text-yellow-500" /> Test Leaderboard
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          View rankings for a specific mock test using the live backend leaderboard.
        </p>
      </header>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-gray-800">Choose a test</h2>
        {testsQuery.isLoading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-gray-400">
            <Loader2 size={16} className="animate-spin" /> Loading tests...
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tests.map((test) => (
              <Link
                key={test._id}
                to="/leaderboard"
                search={{ testId: test._id }}
                className={cn(
                  "rounded-xl border px-3 py-2 text-sm font-medium transition",
                  testId === test._id
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:border-blue-300"
                )}
              >
                {test.title}
              </Link>
            ))}
          </div>
        )}
      </section>

      {!testId && (
        <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
          Select a test to load its leaderboard.
        </div>
      )}

      {testId && leaderboardQuery.isLoading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white py-16 text-gray-400 shadow-sm">
          <Loader2 size={20} className="animate-spin" /> Loading leaderboard...
        </div>
      )}

      {testId && !leaderboardQuery.isLoading && selectedTest && (
        <>
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{selectedTest.title}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedTest.exam} · {selectedTest.totalQuestions} questions · {selectedTest.duration} min
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700">
                {leaderboard.length} ranked attempts
              </div>
            </div>
          </section>

          {topThree.length > 0 && (
            <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[topThree[1], topThree[0], topThree[2]].filter(Boolean).map((entry) => {
                if (!entry) return null;
                return (
                  <div
                    key={`${entry.user?._id ?? "anon"}-${entry.rank}`}
                    className="rounded-2xl border border-gray-100 bg-white p-4 text-center shadow-sm"
                  >
                    <div className="mb-2 flex justify-center text-2xl">
                      {BADGE_ICONS[entry.rank] ?? `#${entry.rank}`}
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      {entry.user?.name ?? "Anonymous"}
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {entry.user?.category ?? "-"} · {entry.user?.targetExam ?? "-"}
                    </div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">
                      {entry.score.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Accuracy {entry.accuracy.toFixed(2)}% · {entry.timeTaken} sec
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-3">
              <h3 className="text-sm font-semibold text-gray-800">Rankings</h3>
            </div>
            <div className="divide-y divide-gray-50">
              {leaderboard.length === 0 && (
                <div className="px-5 py-8 text-sm text-gray-400">No attempts found for this test.</div>
              )}
              {leaderboard.map((entry) => (
                <div
                  key={`${entry.user?._id ?? "anon"}-${entry.rank}`}
                  className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50"
                >
                  <div className="w-8 text-sm font-bold text-gray-700">#{entry.rank}</div>
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 text-center text-sm font-bold leading-9 text-white">
                    {(entry.user?.name ?? "A").slice(0, 1)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-gray-900">
                      {entry.user?.name ?? "Anonymous"}
                    </div>
                    <div className="mt-0.5 text-xs text-gray-500">
                      {entry.user?.category ?? "-"} · {entry.user?.targetExam ?? "-"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">
                      {entry.score.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {entry.accuracy.toFixed(2)}% · {entry.timeTaken}s
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
