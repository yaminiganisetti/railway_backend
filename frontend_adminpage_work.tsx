import { useEffect, useMemo, useState } from "react";
import {
  Settings, Users, FileText, Bell, BarChart2,
  Plus, Edit2, Trash2, Search, CreditCard, Upload, Loader2,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getStoredUser } from "@/lib/store/auth";
import { cn } from "@/lib/utils";

type AdminStats = {
  stats: {
    totalUsers: number;
    totalStudents: number;
    totalAdmins: number;
    totalTests: number;
    totalQuestions: number;
    totalNotifications: number;
    totalSubscriptions: number;
    activeSubscriptions: number;
  };
  recentAttempts: Array<{
    _id: string;
    userId?: { name?: string };
    testId?: { title?: string };
    completedAt: string;
  }>;
};

type UserRow = {
  _id: string;
  name: string;
  email: string;
  role: "student" | "admin" | "content_creator" | "moderator";
  category?: string;
  targetExam?: string;
  isActive?: boolean;
  createdAt: string;
};

type Notification = {
  _id: string;
  title: string;
  examType: string;
  vacancyCount: number;
  applyStart?: string;
  applyEnd?: string;
  examDate?: string;
  officialLink: string;
  eligibility?: string;
  description?: string;
  status?: "upcoming" | "active" | "closed";
};

type Test = {
  _id: string;
  title: string;
  exam: string;
  description?: string;
  totalQuestions: number;
  duration: number;
  totalAttempts?: number;
  negativeMarking?: number;
  questions?: string[];
  difficulty?: "Easy" | "Medium" | "Hard";
  isPremium?: boolean;
};

type Question = {
  _id: string;
  exam?: string;
  subject: string;
  topic: string;
  difficulty: string;
  year?: number;
  language?: string;
  questionText: string;
  options?: Array<{ key: "A" | "B" | "C" | "D"; text: string }>;
  correctOption?: "A" | "B" | "C" | "D";
  explanation?: string;
  isPYQ?: boolean;
};

type Subscription = {
  _id: string;
  plan: string;
  status: string;
  startDate: string;
  endDate: string;
  paymentId?: string;
  userId?: {
    _id: string;
    name?: string;
    email?: string;
    category?: string;
    subscriptionPlan?: string;
  };
};

const TABS = [
  { key: "overview",  icon: BarChart2,  label: "Overview" },
  { key: "questions", icon: FileText,   label: "Questions" },
  { key: "tests",     icon: FileText,   label: "Mock Tests" },
  { key: "notifications", icon: Bell,   label: "Notifications" },
  { key: "users",     icon: Users,      label: "Users" },
  { key: "subscriptions", icon: CreditCard, label: "Subscriptions" },
  { key: "uploads", icon: Upload, label: "Uploads" },
];

export function AdminPage() {
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [showAddTest, setShowAddTest] = useState(false);
  const [showAddNotification, setShowAddNotification] = useState(false);
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [selectedUpload, setSelectedUpload] = useState<File | null>(null);
  const qc = useQueryClient();
  const user = getStoredUser();
  const isAdmin = user?.role === "admin";
  const canContent = isAdmin || user?.role === "content_creator";

  const availableTabs = TABS.filter(t => {
    if (t.key === "overview" || t.key === "users" || t.key === "notifications" || t.key === "subscriptions" || t.key === "uploads") return isAdmin;
    if (t.key === "questions" || t.key === "tests") return canContent;
    return false;
  });

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.find(t => t.key === tab)) {
      setTab(availableTabs[0].key);
    }
  }, [availableTabs, tab]);

  const { data: statsData } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => api.get<AdminStats>("/admin/dashboard"),
    enabled: isAdmin,
  });

  const { data: usersData } = useQuery({
    queryKey: ["admin", "users", search],
    queryFn: () => api.get<{ users: UserRow[] }>(`/admin/users?search=${encodeURIComponent(search)}`),
    enabled: isAdmin,
  });

  const { data: testsData } = useQuery({
    queryKey: ["tests"],
    queryFn: () => api.get<{ tests: Test[] }>("/tests"),
  });

  const { data: notificationsData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get<{ notifications: Notification[] }>("/notifications?limit=100"),
    enabled: isAdmin,
  });

  const { data: questionsData } = useQuery({
    queryKey: ["questions", "admin"],
    queryFn: () => api.get<{ questions: Question[] }>("/questions?limit=100"),
    enabled: canContent,
  });

  const { data: subscriptionsData } = useQuery({
    queryKey: ["admin", "subscriptions"],
    queryFn: () => api.get<{ subscriptions: Subscription[] }>("/admin/subscriptions?limit=100"),
    enabled: isAdmin,
  });

  const updateRole = useMutation({
    mutationFn: (payload: { userId: string; role: UserRow["role"] }) =>
      api.patch(`/admin/users/${payload.userId}/role`, { role: payload.role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { userId: string; isActive: boolean }) =>
      api.patch(`/admin/users/${payload.userId}/status`, { isActive: payload.isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "users"] }),
  });

  const createNotification = useMutation({
    mutationFn: (payload: Omit<Notification, "_id">) => api.post("/admin/notifications", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setShowAddNotification(false);
    },
  });

  const updateNotification = useMutation({
    mutationFn: (payload: { id: string; data: Partial<Notification> }) =>
      api.patch(`/admin/notifications/${payload.id}`, payload.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      setEditingNotification(null);
    },
  });

  const deleteNotification = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/notifications/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const createQuestion = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/admin/questions", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["questions"] });
      setShowAddQuestion(false);
    },
  });

  const updateQuestion = useMutation({
    mutationFn: (payload: { id: string; data: Record<string, unknown> }) =>
      api.patch(`/admin/questions/${payload.id}`, payload.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["questions"] });
      setEditingQuestion(null);
    },
  });

  const deleteQuestion = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/questions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["questions"] }),
  });

  const createTest = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post("/admin/tests", payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tests"] });
      setShowAddTest(false);
    },
  });

  const updateTest = useMutation({
    mutationFn: (payload: { id: string; data: Record<string, unknown> }) =>
      api.patch(`/admin/tests/${payload.id}`, payload.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tests"] });
      setEditingTest(null);
    },
  });

  const deleteTest = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/tests/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tests"] }),
  });

  const uploadPdf = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return api.post<{
        url: string;
        publicId: string;
        resourceType: string;
        originalName: string;
      }>("/uploads/pdf", formData);
    },
  });

  const stats = statsData?.data?.stats;
  const users = usersData?.data?.users ?? [];
  const tests = testsData?.data?.tests ?? [];
  const notifications = notificationsData?.data?.notifications ?? [];
  const questions = questionsData?.data?.questions ?? [];
  const subscriptions = subscriptionsData?.data?.subscriptions ?? [];

  const filteredTests = useMemo(
    () => tests.filter(t => t.title.toLowerCase().includes(search.toLowerCase())),
    [tests, search]
  );

  const filteredQuestions = useMemo(
    () =>
      questions.filter(q => {
        const query = search.toLowerCase();
        return (
          q.subject.toLowerCase().includes(query) ||
          q.topic.toLowerCase().includes(query) ||
          q.questionText.toLowerCase().includes(query)
        );
      }),
    [questions, search]
  );

  const filteredNotifications = useMemo(
    () =>
      notifications.filter(notification => {
        const query = search.toLowerCase();
        return (
          notification.title.toLowerCase().includes(query) ||
          notification.examType.toLowerCase().includes(query)
        );
      }),
    [notifications, search]
  );

  const filteredSubscriptions = useMemo(
    () =>
      subscriptions.filter((subscription) => {
        const query = search.toLowerCase();
        return (
          subscription.plan.toLowerCase().includes(query) ||
          subscription.status.toLowerCase().includes(query) ||
          (subscription.userId?.name ?? "").toLowerCase().includes(query) ||
          (subscription.userId?.email ?? "").toLowerCase().includes(query)
        );
      }),
    [subscriptions, search]
  );

  const handleEditQuestion = async (id: string) => {
    setLoadingQuestion(true);
    try {
      const res = await api.get<{ question: any }>(`/questions/${id}`);
      const q = res.data.question;
      setEditingQuestion({
        _id: q._id,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        year: q.year,
        language: q.language,
        questionText: q.questionText,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        isPYQ: q.isPYQ,
      });
      setShowAddQuestion(false);
    } finally {
      setLoadingQuestion(false);
    }
  };

  return (
    <div className="p-5 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Settings size={20} className="text-blue-600" /> Admin Panel
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage content, tests, and users</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-lg">
          {isAdmin ? "Admin Access" : "Content Creator Access"}
        </div>
      </div>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto">
        {availableTabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all",
              tab === t.key ? "bg-white text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {availableTabs.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-gray-500 text-sm">
          You do not have access to the admin panel.
        </div>
      )}

      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Users", value: stats?.totalUsers ?? 0, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Students", value: stats?.totalStudents ?? 0, color: "text-indigo-600", bg: "bg-indigo-50" },
              { label: "Mock Tests", value: stats?.totalTests ?? 0, color: "text-green-600", bg: "bg-green-50" },
              { label: "Questions", value: stats?.totalQuestions ?? 0, color: "text-purple-600", bg: "bg-purple-50" },
              { label: "Notifications", value: stats?.totalNotifications ?? 0, color: "text-pink-600", bg: "bg-pink-50" },
              { label: "Active Subscriptions", value: stats?.activeSubscriptions ?? 0, color: "text-orange-600", bg: "bg-orange-50" },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                <div className={cn("text-3xl font-extrabold", s.color)}>{s.value}</div>
                <div className="text-gray-600 text-sm font-medium mt-1">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Recent Attempts</h3>
            <div className="space-y-2 text-sm text-gray-600">
              {(statsData?.data?.recentAttempts ?? []).map(a => (
                <div key={a._id} className="flex justify-between">
                  <span>{a.userId?.name ?? "User"} — {a.testId?.title ?? "Test"}</span>
                  <span className="text-xs text-gray-400">{new Date(a.completedAt).toLocaleString()}</span>
                </div>
              ))}
              {(statsData?.data?.recentAttempts?.length ?? 0) === 0 && (
                <div className="text-gray-400">No attempts yet.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "notifications" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">Exam Notifications ({notifications.length})</h3>
            {isAdmin && (
              <button
                onClick={() => {
                  setEditingNotification(null);
                  setShowAddNotification(v => !v);
                }}
                className="flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
              >
                <Plus size={15} /> Add Notification
              </button>
            )}
          </div>

          {isAdmin && (showAddNotification || editingNotification) && (
            <NotificationForm
              initial={editingNotification ?? undefined}
              onCancel={() => {
                setEditingNotification(null);
                setShowAddNotification(false);
              }}
              onSubmit={(payload) => {
                if (editingNotification) {
                  updateNotification.mutate({ id: editingNotification._id, data: payload });
                } else {
                  createNotification.mutate(payload);
                }
              }}
              submitting={createNotification.isPending || updateNotification.isPending}
              submitLabel={editingNotification ? "Update Notification" : "Create Notification"}
            />
          )}

          <div className="space-y-3">
            {filteredNotifications.map(n => (
              <div key={n._id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-gray-800 text-sm">{n.title}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {n.vacancyCount.toLocaleString()} vacancies · {n.examType}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => {
                          setShowAddNotification(false);
                          setEditingNotification(n);
                        }}
                        className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => deleteNotification.mutate(n._id)}
                        className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {filteredNotifications.length === 0 && <div className="text-gray-400">No notifications yet.</div>}
          </div>
        </div>
      )}

      {tab === "questions" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-700">Question Bank</h3>
            {canContent && (
              <button
                onClick={() => setShowAddQuestion(v => !v)}
                className="flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
              >
                <Plus size={15} /> Add Question
              </button>
            )}
          </div>

          {canContent && (showAddQuestion || editingQuestion) && (
            <QuestionForm
              initial={editingQuestion ?? undefined}
              onCancel={() => {
                setEditingQuestion(null);
                setShowAddQuestion(false);
              }}
              onSubmit={(payload) => {
                if (editingQuestion) {
                  updateQuestion.mutate({ id: editingQuestion._id, data: payload });
                } else {
                  createQuestion.mutate(payload);
                }
              }}
              submitting={createQuestion.isPending || updateQuestion.isPending || loadingQuestion}
              submitLabel={editingQuestion ? "Update Question" : "Create Question"}
            />
          )}

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Subject", "Topic", "Difficulty", "Year", "Language", "Actions"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredQuestions.map(q => (
                    <tr key={q._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-medium text-gray-800">{q.subject}</td>
                      <td className="py-3 px-4 text-gray-600">{q.topic}</td>
                      <td className="py-3 px-4 text-gray-600">{q.difficulty}</td>
                      <td className="py-3 px-4 text-gray-600">{q.year ?? "-"}</td>
                      <td className="py-3 px-4 text-gray-600">{q.language ?? "en"}</td>
                      <td className="py-3 px-4">
                        {canContent && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditQuestion(q._id)}
                              className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => deleteQuestion.mutate(q._id)}
                              className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredQuestions.length === 0 && (
                    <tr><td className="py-4 px-4 text-gray-400" colSpan={6}>No questions yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "tests" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative flex-1 max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search tests..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {canContent && (
              <button
                onClick={() => setShowAddTest(v => !v)}
                className="flex items-center gap-1.5 bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
              >
                <Plus size={15} /> Add Test
              </button>
            )}
          </div>

          {canContent && (showAddTest || editingTest) && (
            <TestForm
              initial={editingTest ?? undefined}
              onCancel={() => {
                setEditingTest(null);
                setShowAddTest(false);
              }}
              onSubmit={(payload) => {
                if (editingTest) {
                  updateTest.mutate({ id: editingTest._id, data: payload });
                } else {
                  createTest.mutate(payload);
                }
              }}
              submitting={createTest.isPending || updateTest.isPending}
              submitLabel={editingTest ? "Update Test" : "Create Test"}
            />
          )}

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Test Title", "Exam", "Questions", "Duration", "Attempts", "Actions"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTests.map(test => (
                    <tr key={test._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-medium text-gray-800 max-w-[220px] truncate">{test.title}</td>
                      <td className="py-3 px-4">
                        <span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">{test.exam}</span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{test.totalQuestions}</td>
                      <td className="py-3 px-4 text-gray-600">{test.duration} min</td>
                      <td className="py-3 px-4 text-gray-600">{test.totalAttempts?.toLocaleString?.() ?? 0}</td>
                      <td className="py-3 px-4">
                        {canContent && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setShowAddTest(false);
                                setEditingTest(test);
                              }}
                              className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => deleteTest.mutate(test._id)}
                              className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredTests.length === 0 && (
                    <tr><td className="py-4 px-4 text-gray-400" colSpan={6}>No tests yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative flex-1 max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search users..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["Name", "Email", "Role", "Category", "Exam", "Status", "Actions"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-medium text-gray-800">{user.name}</td>
                      <td className="py-3 px-4 text-gray-600">{user.email}</td>
                      <td className="py-3 px-4">
                        <select
                          value={user.role}
                          onChange={e => updateRole.mutate({ userId: user._id, role: e.target.value as UserRow["role"] })}
                          className="border border-gray-200 rounded-lg px-2 py-1 text-xs bg-white"
                        >
                          <option value="student">Student</option>
                          <option value="admin">Admin</option>
                          <option value="content_creator">Content Creator</option>
                          <option value="moderator">Moderator</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{user.category}</td>
                      <td className="py-3 px-4 text-gray-600">{user.targetExam ?? "-"}</td>
                      <td className="py-3 px-4 text-gray-600">
                        <span className={cn(
                          "rounded-full px-2 py-1 text-xs font-semibold",
                          user.isActive === false ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                        )}>
                          {user.isActive === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => updateStatusMutation.mutate({ userId: user._id, isActive: !(user.isActive === false) })}
                          className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          {user.isActive === false ? "Activate" : "Deactivate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr><td className="py-4 px-4 text-gray-400" colSpan={7}>No users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "subscriptions" && isAdmin && (
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-700">Subscriptions ({subscriptions.length})</h3>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {["User", "Plan", "Status", "Start", "End", "Payment"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-semibold text-gray-600 text-xs">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredSubscriptions.map(subscription => (
                    <tr key={subscription._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-800">{subscription.userId?.name ?? "Unknown user"}</div>
                        <div className="text-xs text-gray-500">{subscription.userId?.email ?? "-"}</div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{subscription.plan}</td>
                      <td className="py-3 px-4 text-gray-600">{subscription.status}</td>
                      <td className="py-3 px-4 text-gray-600">{new Date(subscription.startDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-gray-600">{new Date(subscription.endDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-gray-600">{subscription.paymentId ?? "-"}</td>
                    </tr>
                  ))}
                  {filteredSubscriptions.length === 0 && (
                    <tr><td className="py-4 px-4 text-gray-400" colSpan={6}>No subscriptions found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "uploads" && isAdmin && (
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-700">Admin Uploads</h3>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={e => setSelectedUpload(e.target.files?.[0] ?? null)}
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={!selectedUpload || uploadPdf.isPending}
                onClick={() => selectedUpload && uploadPdf.mutate(selectedUpload)}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {uploadPdf.isPending ? "Uploading..." : "Upload file"}
              </button>
            </div>
            {uploadPdf.data?.data && (
              <div className="rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-800">
                <div className="font-semibold">Upload complete</div>
                <div className="mt-1">{uploadPdf.data.data.originalName}</div>
                <a
                  href={uploadPdf.data.data.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-blue-700 underline"
                >
                  Open uploaded file
                </a>
              </div>
            )}
            {uploadPdf.error instanceof Error && (
              <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                {uploadPdf.error.message}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationForm({
  onSubmit,
  submitting,
  initial,
  onCancel,
  submitLabel,
}: {
  onSubmit: (p: any) => void;
  submitting: boolean;
  initial?: Notification;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    examType: initial?.examType ?? "RRB NTPC",
    vacancyCount: initial?.vacancyCount ?? 0,
    applyStart: initial?.applyStart ? initial.applyStart.slice(0, 10) : "",
    applyEnd: initial?.applyEnd ? initial.applyEnd.slice(0, 10) : "",
    examDate: initial?.examDate ? initial.examDate.slice(0, 10) : "",
    officialLink: initial?.officialLink ?? "",
    eligibility: initial?.eligibility ?? "",
    description: initial?.description ?? "",
    status: (initial?.status ?? "upcoming") as NonNullable<Notification["status"]>,
  });

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Title"
          value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.examType} onChange={e => setForm({ ...form, examType: e.target.value })}>
          {["RRB NTPC", "RRB Group D", "RRB JE", "ALP", "Technician"].map(exam => <option key={exam} value={exam}>{exam}</option>)}
        </select>
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Vacancies" type="number"
          value={form.vacancyCount} onChange={e => setForm({ ...form, vacancyCount: Number(e.target.value) })} />
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.status} onChange={e => setForm({ ...form, status: e.target.value as NonNullable<Notification["status"]> })}>
          {["upcoming", "active", "closed"].map(status => <option key={status} value={status}>{status}</option>)}
        </select>
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Official Link"
          value={form.officialLink} onChange={e => setForm({ ...form, officialLink: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" type="date"
          value={form.applyStart} onChange={e => setForm({ ...form, applyStart: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" type="date"
          value={form.applyEnd} onChange={e => setForm({ ...form, applyEnd: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" type="date"
          value={form.examDate} onChange={e => setForm({ ...form, examDate: e.target.value })} />
        <textarea className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Eligibility"
          value={form.eligibility} onChange={e => setForm({ ...form, eligibility: e.target.value })} />
        <textarea className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Description"
          value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() =>
          onSubmit({
            title: form.title,
            examType: form.examType,
            vacancyCount: form.vacancyCount,
            applyStart: form.applyStart || undefined,
            applyEnd: form.applyEnd || undefined,
            examDate: form.examDate || undefined,
            officialLink: form.officialLink,
            eligibility: form.eligibility || undefined,
            description: form.description || undefined,
            status: form.status,
          })
        }
          disabled={submitting}
          className="bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="bg-gray-100 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function QuestionForm({
  onSubmit,
  submitting,
  initial,
  onCancel,
  submitLabel,
}: {
  onSubmit: (p: any) => void;
  submitting: boolean;
  initial?: Question;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState({
    exam: initial?.exam ?? "RRB NTPC",
    subject: initial?.subject ?? "Mathematics",
    topic: initial?.topic ?? "",
    difficulty: initial?.difficulty ?? "easy",
    year: initial?.year ?? new Date().getFullYear(),
    language: initial?.language ?? "en",
    questionText: initial?.questionText ?? "",
    optionA: initial?.options?.find(option => option.key === "A")?.text ?? "",
    optionB: initial?.options?.find(option => option.key === "B")?.text ?? "",
    optionC: initial?.options?.find(option => option.key === "C")?.text ?? "",
    optionD: initial?.options?.find(option => option.key === "D")?.text ?? "",
    correctOption: (initial?.correctOption ?? "A") as NonNullable<Question["correctOption"]>,
    explanation: initial?.explanation ?? "",
    isPYQ: initial?.isPYQ ?? true,
  });

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.exam} onChange={e => setForm({ ...form, exam: e.target.value })}>
          {["RRB NTPC", "RRB Group D", "RRB JE", "ALP", "Technician"].map(exam => <option key={exam} value={exam}>{exam}</option>)}
        </select>
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Topic"
          value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Year" type="number"
          value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })} />
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>
          {["Mathematics","Reasoning","General Awareness","General Science","Technical"].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
          {["easy","medium","hard"].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
          {["en","hi","te"].map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.correctOption} onChange={e => setForm({ ...form, correctOption: e.target.value as NonNullable<Question["correctOption"]> })}>
          {["A","B","C","D"].map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <textarea className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Question text"
          value={form.questionText} onChange={e => setForm({ ...form, questionText: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Option A"
          value={form.optionA} onChange={e => setForm({ ...form, optionA: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Option B"
          value={form.optionB} onChange={e => setForm({ ...form, optionB: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Option C"
          value={form.optionC} onChange={e => setForm({ ...form, optionC: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Option D"
          value={form.optionD} onChange={e => setForm({ ...form, optionD: e.target.value })} />
        <textarea className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Explanation"
          value={form.explanation} onChange={e => setForm({ ...form, explanation: e.target.value })} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() =>
          onSubmit({
            exam: form.exam,
            subject: form.subject,
            topic: form.topic,
            difficulty: form.difficulty,
            year: form.year,
            language: form.language,
            questionText: form.questionText,
            options: [
              { key: "A", text: form.optionA },
              { key: "B", text: form.optionB },
              { key: "C", text: form.optionC },
              { key: "D", text: form.optionD },
            ],
            correctOption: form.correctOption,
            explanation: form.explanation,
            isPYQ: form.isPYQ,
          })
        }
          disabled={submitting}
          className="bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="bg-gray-100 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function TestForm({
  onSubmit,
  submitting,
  initial,
  onCancel,
  submitLabel,
}: {
  onSubmit: (p: any) => void;
  submitting: boolean;
  initial?: Test;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    exam: initial?.exam ?? "RRB NTPC",
    description: initial?.description ?? "",
    duration: initial?.duration ?? 60,
    negativeMarking: initial?.negativeMarking ?? 0.33,
    questionIds: initial?.questions?.join(", ") ?? "",
    difficulty: (initial?.difficulty ?? "Medium") as NonNullable<Test["difficulty"]>,
    isPremium: initial?.isPremium ?? false,
  });
  const isEdit = Boolean(initial);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Test Title"
          value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.exam} onChange={e => setForm({ ...form, exam: e.target.value })}>
          {["RRB NTPC", "RRB Group D", "RRB JE", "ALP", "Technician"].map(exam => <option key={exam} value={exam}>{exam}</option>)}
        </select>
        <textarea className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Description"
          value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Duration (minutes)" type="number"
          value={form.duration} onChange={e => setForm({ ...form, duration: Number(e.target.value) })} />
        <input className="border rounded-lg px-3 py-2 text-sm" placeholder="Negative Marking (0.33)"
          value={form.negativeMarking} onChange={e => setForm({ ...form, negativeMarking: Number(e.target.value) })} />
        <select className="border rounded-lg px-3 py-2 text-sm"
          value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value as NonNullable<Test["difficulty"]> })}>
          {["Easy", "Medium", "Hard"].map(value => <option key={value} value={value}>{value}</option>)}
        </select>
        <label className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm text-gray-600">
          <input type="checkbox" checked={form.isPremium} onChange={e => setForm({ ...form, isPremium: e.target.checked })} />
          Premium test
        </label>
        <input className="border rounded-lg px-3 py-2 text-sm md:col-span-2" placeholder="Question IDs (comma separated)"
          value={form.questionIds} onChange={e => setForm({ ...form, questionIds: e.target.value })} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button
          onClick={() => {
          const ids = form.questionIds.split(",").map(s => s.trim()).filter(Boolean);
          if (isEdit && ids.length === 0) {
            onSubmit({
              title: form.title,
              exam: form.exam,
              description: form.description,
              duration: form.duration,
              negativeMarking: form.negativeMarking,
              difficulty: form.difficulty,
              isPremium: form.isPremium,
            });
            return;
          }
          const totalQuestions = ids.length || 1;
          onSubmit({
            title: form.title,
            exam: form.exam,
            description: form.description,
            duration: form.duration,
            totalQuestions,
            totalMarks: totalQuestions,
            negativeMarking: form.negativeMarking,
            sections: [
              { subject: "General", questionCount: totalQuestions, marksPerQuestion: 1, negativeMarks: form.negativeMarking },
            ],
            questions: ids,
            difficulty: form.difficulty,
            isPremium: form.isPremium,
          });
        }}
          disabled={submitting}
          className="bg-blue-600 text-white text-sm font-semibold px-4 py-2 rounded-lg"
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="bg-gray-100 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
