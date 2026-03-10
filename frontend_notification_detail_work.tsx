import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, Calendar, ExternalLink, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface ApiNotification {
  _id: string;
  title: string;
  examType: string;
  vacancyCount: number;
  applyStart: string;
  applyEnd: string;
  examDate: string;
  officialLink: string;
  postedAt: string;
  eligibility?: string;
  description?: string;
  status?: "upcoming" | "active" | "closed";
}

export function NotificationDetailPage() {
  const { notificationId } = useParams({ from: "/_layout/notifications/$notificationId" });

  const { data, isLoading, error } = useQuery({
    queryKey: ["notification", notificationId],
    queryFn: () =>
      api.get<{ notification?: ApiNotification } | ApiNotification>(`/notifications/${notificationId}`),
  });

  const notification =
    (data?.data as { notification?: ApiNotification } | undefined)?.notification ??
    (data?.data as ApiNotification | undefined);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[60vh] text-gray-400 gap-2"><Loader2 size={20} className="animate-spin" /> Loading notification...</div>;
  }

  if (error || !notification) {
    return (
      <div className="p-5 max-w-4xl mx-auto">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          Notification not found or failed to load.
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 max-w-4xl mx-auto space-y-5">
      <div>
        <div className="flex items-center gap-2 text-sm text-blue-600 font-medium mb-2">
          <Bell size={16} /> {notification.examType}
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{notification.title}</h1>
        <p className="text-gray-400 text-sm mt-1">Posted on {formatDate(notification.postedAt)}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Vacancies" value={notification.vacancyCount.toLocaleString("en-IN")} />
        <StatCard label="Apply Start" value={formatDate(notification.applyStart)} />
        <StatCard label="Apply End" value={formatDate(notification.applyEnd)} />
        <StatCard label="Exam Date" value={formatDate(notification.examDate)} />
      </div>

      {notification.description && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-2">Overview</h2>
          <p className="text-sm text-gray-600 leading-relaxed">{notification.description}</p>
        </div>
      )}

      {notification.eligibility && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-2">Eligibility</h2>
          <p className="text-sm text-gray-600 leading-relaxed">{notification.eligibility}</p>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
        <div>
          <div className="font-semibold text-blue-800">Official notification link</div>
          <div className="text-sm text-blue-600 mt-1">Open the official recruitment notice before applying.</div>
        </div>
        <a href={notification.officialLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition">
          Open Notice <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className="text-xs text-gray-400 uppercase tracking-wide">{label}</div>
      <div className="text-lg font-bold text-gray-900 mt-1">{value}</div>
    </div>
  );
}
