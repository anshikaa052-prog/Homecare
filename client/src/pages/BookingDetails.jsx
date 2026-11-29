
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const API_URL = import.meta.env.VITE_API_URL;

const statusSteps = [
  { value: "pending", label: "Booking Received" },
  { value: "confirmed", label: "Booking Confirmed" },
  { value: "assigned", label: "Professional Assigned" },
  { value: "in-progress", label: "Service In Progress" },
  { value: "completed", label: "Service Completed" },
];

function formatDate(date) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function BookingDetails() {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBooking = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in to view booking details.");
      }

      const response = await fetch(
        `${API_URL}/bookings/${bookingId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch booking details");
      }

      setBooking(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const currentStatus = booking?.status;

  const currentStep = statusSteps.findIndex(
    (step) => step.value === currentStatus
  );

  const statusHistory = booking?.statusHistory || [];

  if (loading) {
    return (
      <p className="py-16 text-center">
        Loading booking details...
      </p>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <p className="text-red-600">{error}</p>

            <Button onClick={fetchBooking}>
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!booking) return null;

  const isCancelled = currentStatus === "cancelled";

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">

        {/* Page Heading */}
        <div>
          <h1 className="text-3xl font-bold">
            Booking Details
          </h1>

          <p className="mt-2 text-gray-600">
            Track your home service booking and its progress.
          </p>
        </div>

        {/* Booking Status */}
        <Card>
          <CardContent className="space-y-3 py-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-500">
                  Booking ID
                </p>

                <p className="break-all font-semibold">
                  {booking._id}
                </p>
              </div>

              <span
                className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${
                  isCancelled
                    ? "bg-red-100 text-red-700"
                    : currentStatus === "completed"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                }`}
              >
                {currentStatus}
              </span>
            </div>

            <div className="border-t pt-3 text-sm text-gray-500">
              Created: {formatDate(booking.createdAt)}
            </div>
          </CardContent>
        </Card>

        {/* Booking Progress Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Booking Progress</CardTitle>
          </CardHeader>

          <CardContent>
            {isCancelled ? (
              <div className="rounded-lg bg-red-50 p-4">
                <p className="font-semibold text-red-700">
                  Booking Cancelled
                </p>

                <p className="mt-1 text-sm text-red-600">
                  This booking is no longer active.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {statusSteps.map((step, index) => {
                  const isCompleted = index < currentStep;
                  const isCurrent = index === currentStep;

                  return (
                    <div
                      key={step.value}
                      className="flex items-start gap-4"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          isCompleted
                            ? "bg-green-600 text-white"
                            : isCurrent
                              ? "bg-blue-600 text-white"
                              : "bg-gray-200 text-gray-500"
                        }`}
                      >
                        {isCompleted ? "✓" : index + 1}
                      </div>

                      <div className="flex-1 border-b pb-4">
                        <p
                          className={`font-semibold ${
                            isCurrent
                              ? "text-blue-700"
                              : isCompleted
                                ? "text-green-700"
                                : "text-gray-500"
                          }`}
                        >
                          {step.label}
                        </p>

                        {isCurrent && (
                          <p className="mt-1 text-sm text-blue-600">
                            Current Status
                          </p>
                        )}

                        {isCompleted && (
                          <p className="mt-1 text-sm text-green-600">
                            Previous Stage
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recorded Status History */}
        <Card>
          <CardHeader>
            <CardTitle>Recorded Status Updates</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {statusHistory.length === 0 ? (
              <p className="text-sm text-gray-500">
                No status updates have been recorded yet.
              </p>
            ) : (
              statusHistory.map((history, index) => (
                <div
                  key={`${history.status}-${index}`}
                  className="border-l-2 border-primary pb-4 pl-4"
                >
                  <p className="font-semibold capitalize">
                    {history.status.replace("-", " ")}
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    {history.note}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(history.changedAt)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Service Information */}
        <Card>
          <CardHeader>
            <CardTitle>Service Information</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3">
            <h3 className="text-xl font-bold">
              {booking.service?.name}
            </h3>

            <p className="text-gray-600">
              {booking.service?.description}
            </p>

            <p>
              <span className="text-gray-500">Category: </span>
              <span className="font-medium capitalize">
                {booking.service?.category}
              </span>
            </p>

            <p>
              <span className="text-gray-500">Booking Date: </span>
              <span className="font-medium">
                {new Date(booking.bookingDate).toLocaleDateString(
                  "en-IN",
                  {
                    timeZone: "Asia/Kolkata",
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  }
                )}
              </span>
            </p>

            <p>
              <span className="text-gray-500">Time Slot: </span>
              <span className="font-medium">
                {booking.timeSlot} IST
              </span>
            </p>

            <p>
              <span className="text-gray-500">Address: </span>
              <span className="font-medium">
                {booking.address}, {booking.city}
              </span>
            </p>

            <p>
              <span className="text-gray-500">Priority: </span>
              <span className="font-semibold capitalize">
                {booking.priority}
              </span>
            </p>
          </CardContent>
        </Card>

        {/* Customer Information */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Information</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2">
            <p>
              <span className="text-gray-500">Name: </span>
              {booking.customer?.name}
            </p>

            <p>
              <span className="text-gray-500">Email: </span>
              {booking.customer?.email}
            </p>

            <p>
              <span className="text-gray-500">Phone: </span>
              {booking.customer?.phone || "Not provided"}
            </p>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle>Assigned Professional</CardTitle>
          </CardHeader>

          <CardContent>
            {booking.professional ? (
              <div className="space-y-2">
                <p className="font-semibold">
                  {booking.professional.name}
                </p>

                <p className="text-gray-600">
                  {booking.professional.phone || "Phone not available"}
                </p>
              </div>
            ) : (
              <p className="text-gray-500">
                No professional assigned yet. Your booking is awaiting assignment.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Subscription Information */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription Details</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2">
            <p className="capitalize">
              Plan: {booking.subscription?.plan}
            </p>

            <p className="capitalize">
              Billing: {booking.subscription?.billingPeriod}
            </p>

            <p className="capitalize">
              Subscription Status: {booking.subscription?.status}
            </p>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Summary</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span>Service Price</span>
              <span>₹{booking.servicePrice}</span>
            </div>

            <div className="flex justify-between">
              <span>
                Emergency Discount ({booking.emergencyDiscountPercent}%)
              </span>
              <span>
                -₹{booking.emergencyDiscountAmount}
              </span>
            </div>

            <div className="flex justify-between border-t pt-3 text-lg font-bold">
              <span>Final Amount</span>
              <span>₹{booking.finalAmount}</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={fetchBooking}>
            Refresh Status
          </Button>

          <Link to="/booking">
            <Button>Book Another Service</Button>
          </Link>
        </div>

      </div>
    </div>
  );
}

export default BookingDetails;
