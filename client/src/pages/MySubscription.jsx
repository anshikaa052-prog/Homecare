
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const API_URL = import.meta.env.VITE_API_URL;

const plans = [
  { plan: "basic", billingPeriod: "month", name: "Basic", price: 499, duration: "Monthly" },
  { plan: "standard", billingPeriod: "month", name: "Standard", price: 999, duration: "Monthly" },
  { plan: "standard", billingPeriod: "quarter", name: "Standard", price: 2699, duration: "Quarterly" },
  { plan: "premium", billingPeriod: "year", name: "Premium", price: 9999, duration: "Yearly" },
];

function MySubscription() {
  const [subscription, setSubscription] = useState(null);
  const [planDetails, setPlanDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noSubscription, setNoSubscription] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentDetails, setPaymentDetails] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [message, setMessage] = useState("");

  const fetchSubscription = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/subscriptions/my-subscription`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 404) {
        setSubscription(null);
        setPlanDetails(null);
        setNoSubscription(true);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch subscription");
      }

      setSubscription(data.subscription);
      setPlanDetails(data.planDetails);
      setNoSubscription(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, []);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const usage = subscription?.usage || {};
  const fairUseCap = planDetails?.entitlements?.fairUseCap || {};

  const gst = selectedPlan ? selectedPlan.price * 0.18 : 0;
  const total = selectedPlan ? selectedPlan.price + gst : 0;

  const handleChangeSubscription = async () => {
    if (!selectedPlan || !paymentDetails.trim()) {
      setMessage("Please enter your payment details.");
      return;
    }

    if (
      paymentMethod === "card" &&
      !/^\d{4}$/.test(paymentDetails.trim())
    ) {
      setMessage("Enter only the last 4 digits of the test card.");
      return;
    }

    try {
      setProcessing(true);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/payments/change-subscription`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            plan: selectedPlan.plan,
            billingPeriod: selectedPlan.billingPeriod,
            paymentMethod,
            paymentDetails:
              paymentMethod === "card"
                ? `Card ending in ${paymentDetails.trim()}`
                : paymentDetails.trim(),
            status: simulateFailure ? "failed" : "successful",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subscription change failed");
      }

      if (simulateFailure) {
        setMessage(
          "Payment failed. Your existing subscription remains active."
        );
      } else {
        setMessage("Subscription changed successfully!");
        setSelectedPlan(null);
        setPaymentDetails("");
        setSimulateFailure(false);
        await fetchSubscription();
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel your subscription immediately? No automatic refund will be processed."
    );

    if (!confirmed) return;

    try {
      setCancelling(true);
      setMessage("");

      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/subscriptions/my-subscription`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel subscription");
      }

      setSubscription(null);
      setPlanDetails(null);
      setSelectedPlan(null);
      setNoSubscription(true);
      setMessage("Subscription cancelled successfully.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <p className="py-16 text-center">Loading subscription...</p>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <p className="text-red-600">{error}</p>
            <Button onClick={fetchSubscription}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (noSubscription || !subscription) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <Card>
            <CardContent className="space-y-4 py-10 text-center">
              <h1 className="text-2xl font-bold">My Subscription</h1>

              <p className="text-gray-600">
                {message || "You don't have an active subscription."}
              </p>

              <Link to="/checkout">
                <Button>Choose a Plan</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold">My Subscription</h1>
          <p className="mt-2 text-gray-600">
            Manage your current plan and subscription usage.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Current Plan</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold capitalize">
                  {subscription.plan} Plan
                </h2>
                <p className="text-gray-500">
                  {subscription.billingPeriod}
                </p>
              </div>

              <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
                Active
              </span>
            </div>

            <p className="text-2xl font-bold">
              ₹{subscription.amount}
            </p>

            <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-gray-500">Start Date</p>
                <p className="font-semibold">
                  {formatDate(subscription.startDate)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">Expiry Date</p>
                <p className="font-semibold">
                  {formatDate(subscription.endDate)}
                </p>
              </div>
            </div>

            <div className="border-t pt-4">
              <button
                type="button"
                disabled={cancelling || processing}
                onClick={handleCancelSubscription}
                className="rounded-md border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Cancel Subscription"}
              </button>

              <p className="mt-2 text-xs text-gray-500">
                Cancellation takes effect immediately. No automatic refund is processed.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Usage Details</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {Object.keys(fairUseCap).length === 0 ? (
              <p className="text-gray-500">
                No fair-use limits configured for this plan.
              </p>
            ) : (
              Object.entries(fairUseCap).map(([category, limit]) => (
                <div key={category} className="space-y-2">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium capitalize">
                      {category}
                    </span>
                    <span className="text-sm text-gray-600">
                      {usage[category] || 0} / {limit} used
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.min(
                          100,
                          ((usage[category] || 0) / limit) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Subscription Plan</CardTitle>
            <p className="text-sm text-gray-500">
              Select a different plan to upgrade or downgrade.
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            {plans.map((plan) => {
              const isCurrent =
                plan.plan === subscription.plan &&
                plan.billingPeriod === subscription.billingPeriod;

              return (
                <button
                  key={`${plan.plan}-${plan.billingPeriod}`}
                  type="button"
                  disabled={isCurrent || processing || cancelling}
                  onClick={() => {
                    setSelectedPlan(plan);
                    setMessage("");
                    setPaymentDetails("");
                  }}
                  className={`w-full rounded-lg border p-4 text-left transition ${
                    isCurrent
                      ? "cursor-not-allowed border-green-300 bg-green-50"
                      : selectedPlan?.plan === plan.plan &&
                          selectedPlan?.billingPeriod === plan.billingPeriod
                        ? "border-primary bg-primary/5"
                        : "border-gray-200 hover:border-primary"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{plan.name}</p>
                      <p className="text-sm text-gray-500">
                        {plan.duration}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold">₹{plan.price}</p>
                      {isCurrent && (
                        <span className="text-xs font-semibold text-green-700">
                          Current Plan
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {selectedPlan && (
          <Card>
            <CardHeader>
              <CardTitle>Confirm Plan Change</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2 rounded-lg border p-4">
                <div className="flex justify-between">
                  <span>Plan Amount</span>
                  <span>₹{selectedPlan.price.toFixed(2)}</span>
                </div>

                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span>₹{gst.toFixed(2)}</span>
                </div>

                <div className="flex justify-between border-t pt-3 font-bold">
                  <span>Total Amount</span>
                  <span>₹{total.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-medium">Payment Method</label>

                <select
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(e.target.value);
                    setPaymentDetails("");
                  }}
                  className="w-full rounded-md border bg-white p-3"
                >
                  <option value="upi">UPI</option>
                  <option value="card">Credit / Debit Card</option>
                  <option value="netbanking">Net Banking</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="font-medium">
                  {paymentMethod === "upi"
                    ? "UPI ID"
                    : paymentMethod === "card"
                      ? "Last 4 digits of test card"
                      : "Bank Name"}
                </label>

                <input
                  value={paymentDetails}
                  onChange={(e) => setPaymentDetails(e.target.value)}
                  placeholder={
                    paymentMethod === "upi"
                      ? "example@upi"
                      : paymentMethod === "card"
                        ? "1234"
                        : "Enter bank name"
                  }
                  maxLength={paymentMethod === "card" ? 4 : 100}
                  className="w-full rounded-md border bg-white p-3"
                />
              </div>

              <label className="flex items-center gap-3 rounded-lg border border-dashed p-3 text-sm">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                />
                Simulate payment failure
              </label>

              <p className="text-xs text-gray-500">
                Dummy payment only. Never enter real card details or CVV.
                A successful change starts a new billing period.
              </p>

              {message && (
                <p className="rounded-md bg-gray-100 p-3 text-sm">
                  {message}
                </p>
              )}

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  disabled={processing}
                  onClick={() => {
                    setSelectedPlan(null);
                    setMessage("");
                  }}
                >
                  Cancel
                </Button>

                <Button
                  disabled={processing || !paymentDetails.trim()}
                  onClick={handleChangeSubscription}
                >
                  {processing
                    ? "Processing..."
                    : `Pay ₹${total.toFixed(2)}`}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {message && !selectedPlan && (
          <p className="rounded-md bg-gray-100 p-4 text-sm">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

export default MySubscription;
