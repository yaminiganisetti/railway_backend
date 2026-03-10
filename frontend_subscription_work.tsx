import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CreditCard, Loader2, Shield, Zap } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface SubscriptionData {
  plan: "Free" | "Monthly" | "Quarterly" | "Annual";
  status: "active" | "expired" | "cancelled";
  startDate: string | null;
  endDate: string | null;
  paymentId: string | null;
  isPremium: boolean;
}

const PLANS = [
  { id: "Free", name: "Free", price: 0, duration: "Forever", features: ["1 mock test per week", "Basic PYQ access", "Exam notifications"], isPopular: false },
  { id: "Monthly", name: "Monthly", price: 199, duration: "per month", features: ["Unlimited mock tests", "Full PYQ bank", "Analytics", "Study planner"], isPopular: true, badge: "Most Popular" },
  { id: "Quarterly", name: "Quarterly", price: 499, duration: "per 3 months", features: ["Everything in Monthly", "Advanced analytics", "Longer savings"], isPopular: false, badge: "Save More" },
  { id: "Annual", name: "Annual", price: 999, duration: "per year", features: ["Everything in Quarterly", "Best value", "Priority support"], isPopular: false, badge: "Best Value" },
] as const;

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function SubscriptionPage() {
  const qc = useQueryClient();
  const [paymentState, setPaymentState] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["subscription", "me"],
    queryFn: () => api.get<SubscriptionData>("/subscription/me"),
  });

  const subscription = data?.data;

  const createOrder = useMutation({
    mutationFn: (plan: "Monthly" | "Quarterly" | "Annual") => api.post<{ plan: string; amount: number; currency: string; orderId: string; key: string }>("/payments/create-order", { plan }),
  });

  const verifyPayment = useMutation({
    mutationFn: (payload: { plan: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) =>
      api.post<{ plan: string; status: string; startDate: string; endDate: string; paymentId: string }>("/payments/verify", payload),
    onSuccess: async () => {
      setPaymentState({ type: "success", message: "Subscription activated successfully." });
      await qc.invalidateQueries({ queryKey: ["subscription", "me"] });
    },
    onError: (err) => {
      setPaymentState({ type: "error", message: err instanceof Error ? err.message : "Payment verification failed." });
    },
  });

  const currentPlan = subscription?.plan ?? "Free";

  const currentPlanId = useMemo(() => currentPlan.toLowerCase(), [currentPlan]);

  const handleSubscribe = async (planId: "Monthly" | "Quarterly" | "Annual") => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      toast.error("Failed to load Razorpay checkout.");
      return;
    }

    try {
      const orderResponse = await createOrder.mutateAsync(planId);
      const order = orderResponse.data;
      const razorpay = new window.Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        name: "RailwayPrep",
        description: `${planId} subscription`,
        order_id: order.orderId,
        handler: async (response: Record<string, string>) => {
          await verifyPayment.mutateAsync({
            plan: planId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        theme: { color: "#1d4ed8" },
      });
      razorpay.open();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create order.");
    }
  };

  useEffect(() => {
    if (verifyPayment.isSuccess) {
      toast.success("Payment verified and subscription activated.");
    }
  }, [verifyPayment.isSuccess]);

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center justify-center gap-2 mb-2">
          <CreditCard size={24} className="text-blue-600" /> Choose Your Plan
        </h1>
        <p className="text-gray-500">Live subscription and Razorpay checkout integration.</p>
      </div>

      {paymentState && (
        <div className={cn("rounded-xl p-4 text-sm font-medium", paymentState.type === "success" ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-700")}>
          {paymentState.message}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
          <Loader2 size={20} className="animate-spin" /> Loading subscription...
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center text-sm text-blue-700">
          Current plan: <span className="font-bold">{subscription?.plan ?? "Free"}</span>
          <span className="ml-2">? Status: <span className="font-semibold uppercase">{subscription?.status ?? "active"}</span></span>
          {subscription?.endDate && <span className="ml-2">? Valid till {new Date(subscription.endDate).toLocaleDateString("en-IN")}</span>}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCurrent = plan.id.toLowerCase() === currentPlanId;
          return (
            <div key={plan.id} className={cn("rounded-2xl border-2 p-5 flex flex-col relative transition-shadow", plan.isPopular ? "border-blue-500 shadow-xl shadow-blue-100" : "border-gray-100 shadow-sm hover:shadow-md")}>
              {"badge" in plan && plan.badge && (
                <div className={cn("absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap", plan.isPopular ? "bg-blue-600 text-white" : "bg-gray-800 text-white")}>
                  {plan.badge}
                </div>
              )}
              <div className="mb-4">
                <h3 className="font-bold text-gray-900 text-lg">{plan.name}</h3>
                <div className="flex items-end gap-1 mt-1">
                  <span className="text-3xl font-extrabold text-gray-900">?{plan.price}</span>
                  <span className="text-gray-400 text-sm mb-1">/{plan.duration}</span>
                </div>
              </div>
              <ul className="flex-1 space-y-2.5 mb-5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 size={15} className="text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <div className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-500 text-sm font-semibold text-center">Current Plan ?</div>
              ) : plan.id === "Free" ? (
                <div className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-500 text-sm font-semibold text-center">Default Plan</div>
              ) : (
                <button onClick={() => handleSubscribe(plan.id)} disabled={createOrder.isPending || verifyPayment.isPending} className={cn("w-full py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2", plan.isPopular ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-900 text-white hover:bg-gray-800", (createOrder.isPending || verifyPayment.isPending) && "opacity-60") }>
                  <Zap size={14} /> {createOrder.isPending || verifyPayment.isPending ? "Processing..." : "Subscribe Now"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex items-center justify-center gap-3 text-sm text-gray-500">
        <Shield size={16} className="text-green-500" /> Secured payments via Razorpay ? UPI ? Cards ? Net Banking
      </div>
    </div>
  );
}
