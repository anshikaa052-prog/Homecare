
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const API_URL = import.meta.env.VITE_API_URL;

function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (status) params.append("status", status);
      if (paymentMethod) params.append("paymentMethod", paymentMethod);

      const response = await fetch(
        `${API_URL}/payments/history?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch payment history");
      }

      setPayments(data.payments || []);
      setPagination(data.pagination || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [page, status, paymentMethod]);

  const downloadInvoice = (payment) => {
    const invoiceContent = `
HOMECARE - PAYMENT INVOICE

Invoice Number: ${payment.invoiceNumber || "Not available"}
Transaction ID: ${payment.transactionId || "Not available"}

Plan: ${payment.plan}
Billing Period: ${payment.billingPeriod}

Plan Amount: Rs. ${payment.planAmount}
GST (18%): Rs. ${payment.gst}
Total Amount: Rs. ${payment.totalAmount}

Payment Method: ${payment.paymentMethod}
Payment Status: ${payment.status}

Date: ${new Date(payment.createdAt).toLocaleString("en-IN")}
`;

    const blob = new Blob([invoiceContent], {
      type: "text/plain",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Homecare-Invoice-${payment.invoiceNumber || payment._id}.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toFixed(2)}`;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Payment History</h1>
          <p className="mt-2 text-gray-600">
            View your previous payments and download invoices.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filter Payments</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 sm:flex-row">
            <select
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
              className="rounded-md border p-2"
            >
              <option value="">All Statuses</option>
              <option value="successful">Successful</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={paymentMethod}
              onChange={(e) => {
                setPage(1);
                setPaymentMethod(e.target.value);
              }}
              className="rounded-md border p-2"
            >
              <option value="">All Payment Methods</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="netbanking">Net Banking</option>
            </select>

            <Button
              variant="outline"
              onClick={() => {
                setStatus("");
                setPaymentMethod("");
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>

        {loading ? (
          <p className="py-10 text-center">Loading payments...</p>
        ) : error ? (
          <p className="rounded-md bg-red-50 p-4 text-red-600">{error}</p>
        ) : payments.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-gray-500">
              No payment records found.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {payments.map((payment) => (
              <Card key={payment._id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold capitalize">
                      {payment.plan} Plan - {payment.billingPeriod}
                    </h3>

                    <p className="text-sm text-gray-500">
                      {new Date(payment.createdAt).toLocaleString("en-IN")}
                    </p>

                    <p className="text-sm">
                      Payment Method: {payment.paymentMethod.toUpperCase()}
                    </p>

                    <p className="text-sm">
                      Transaction ID: {payment.transactionId || "N/A"}
                    </p>

                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                        payment.status === "successful"
                          ? "bg-green-100 text-green-700"
                          : payment.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>

                  <div className="space-y-3 sm:text-right">
                    <p className="text-xl font-bold">
                      {formatAmount(payment.totalAmount)}
                    </p>

                    <Button
                      variant="outline"
                      onClick={() => downloadInvoice(payment)}
                    >
                      Download Invoice
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              Previous
            </Button>

            <span className="text-sm">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <Button
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentHistory;
