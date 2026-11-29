
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const API_URL = import.meta.env.VITE_API_URL;

const getTodayIST = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

function Booking() {
  const [services, setServices] = useState([]);
  const [subscriptionData, setSubscriptionData] = useState(null);

  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayIST());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Agra");
  const [isEmergency, setIsEmergency] = useState(false);

  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [bookingResult, setBookingResult] = useState(null);

  const getHeaders = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please log in to continue.");
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchSubscription = async () => {
    const response = await fetch(
      `${API_URL}/subscriptions/my-subscription`,
      {
        headers: getHeaders(),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch subscription");
    }

    setSubscriptionData(data);
  };

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = getHeaders();

      const [servicesResponse, subscriptionResponse] =
        await Promise.all([
          fetch(`${API_URL}/bookings/services`, { headers }),
          fetch(`${API_URL}/subscriptions/my-subscription`, {
            headers,
          }),
        ]);

      const servicesData = await servicesResponse.json();
      const subscriptionData = await subscriptionResponse.json();

      if (!servicesResponse.ok) {
        throw new Error(
          servicesData.message || "Unable to load services"
        );
      }

      if (!subscriptionResponse.ok) {
        throw new Error(
          subscriptionData.message ||
            "An active subscription is required"
        );
      }

      setServices(servicesData.services || []);
      setSubscriptionData(subscriptionData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const fetchSlots = async () => {
      try {
        setSlotsLoading(true);
        setSlots([]);
        setSelectedSlot("");

        const response = await fetch(
          `${API_URL}/bookings/slots?date=${encodeURIComponent(
            selectedDate
          )}`,
          {
            headers: getHeaders(),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load time slots");
        }

        setSlots(data.slots || []);
      } catch (err) {
        setMessage(err.message);
      } finally {
        setSlotsLoading(false);
      }
    };

    fetchSlots();
  }, [selectedDate]);

  const usage = subscriptionData?.usage || {};

  const fairUseCap =
    subscriptionData?.planDetails?.entitlements?.fairUseCap || {};

  const planLimit =
    subscriptionData?.planDetails?.entitlements?.limit;

  const getServiceUsage = (category) => {
    const used = usage[category] || 0;

    const limit =
      fairUseCap[category] ??
      (typeof planLimit === "object" && planLimit !== null
        ? planLimit[category]
        : null);

    return {
      used,
      limit,
      remaining:
        limit === null || limit === undefined
          ? null
          : Math.max(0, Number(limit) - used),
    };
  };

  const handleCreateBooking = async () => {
    if (!selectedService) {
      setMessage("Please select a service.");
      return;
    }

    if (!selectedDate || !selectedSlot || !address.trim()) {
      setMessage("Please complete all booking details.");
      return;
    }

    try {
      setProcessing(true);
      setMessage("");
      setBookingResult(null);

      const response = await fetch(`${API_URL}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getHeaders(),
        },
        body: JSON.stringify({
          serviceId: selectedService._id,
          bookingDate: selectedDate,
          timeSlot: selectedSlot,
          address: address.trim(),
          city,
          isEmergency,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Booking failed");
      }

      setBookingResult(data);
      setMessage("Your booking has been created successfully!");

      setSelectedSlot("");
      setAddress("");
      setIsEmergency(false);

      await fetchSubscription();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setProcessing(false);
    }
  };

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
            <Button onClick={fetchInitialData}>Try Again</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">

        <div>
          <h1 className="text-3xl font-bold">Book a Service</h1>
          <p className="mt-2 text-gray-600">
            Choose a home service and schedule your booking.
          </p>
        </div>

        {/* Current Subscription */}
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <p className="text-sm text-gray-500">
                Your Current Plan
              </p>
              <p className="text-xl font-bold capitalize">
                {subscriptionData?.subscription?.plan} -{" "}
                {subscriptionData?.subscription?.billingPeriod}
              </p>
            </div>

            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-semibold text-green-700">
              Active
            </span>
          </CardContent>
        </Card>

        {/* Service Selection */}
        <Card>
          <CardHeader>
            <CardTitle>1. Select a Service</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => {
                const serviceUsage = getServiceUsage(
                  service.category
                );

                const isSelected =
                  selectedService?._id === service._id;

                return (
                  <button
                    key={service._id}
                    type="button"
                    onClick={() => {
                      setSelectedService(service);
                      setMessage("");
                      setBookingResult(null);
                    }}
                    className={`rounded-xl border p-5 text-left transition ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-2 ring-primary"
                        : "border-gray-200 bg-white hover:border-primary"
                    }`}
                  >
                    <h3 className="font-bold">{service.name}</h3>

                    <p className="mt-2 text-sm text-gray-500">
                      {service.description}
                    </p>

                    <p className="mt-3 text-lg font-bold">
                      ₹{service.basePrice}
                    </p>

                    <div className="mt-3">
                      {serviceUsage.limit === null ||
                      serviceUsage.limit === undefined ? (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                          Unlimited bookings
                        </span>
                      ) : (
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          {serviceUsage.remaining} of{" "}
                          {serviceUsage.limit} left
                        </span>
                      )}
                    </div>

                    {isSelected && (
                      <p className="mt-3 text-sm font-semibold text-primary">
                        Selected
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Date and Slots */}
        <Card>
          <CardHeader>
            <CardTitle>2. Choose Date and Time</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="font-medium">Booking Date</label>

              <input
                type="date"
                min={getTodayIST()}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-md border bg-white p-3 sm:max-w-xs"
              />
            </div>

            <div className="space-y-3">
              <label className="font-medium">
                Available Time Slots (IST)
              </label>

              {slotsLoading ? (
                <p className="text-sm text-gray-500">
                  Loading time slots...
                </p>
              ) : slots.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No future time slots available for this date.
                  Please choose another date.
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-lg border px-4 py-3 text-sm font-medium transition ${
                        selectedSlot === slot
                          ? "border-primary bg-primary text-white"
                          : "border-gray-200 bg-white hover:border-primary"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Address */}
        <Card>
          <CardHeader>
            <CardTitle>3. Service Address</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="font-medium">Complete Address</label>

              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your complete home address"
                className="w-full rounded-md border bg-white p-3"
              />
            </div>

            <div className="space-y-2">
              <label className="font-medium">City</label>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-md border bg-white p-3 sm:max-w-xs"
              >
                <option value="Delhi">Delhi</option>
                <option value="Agra">Agra</option>
                <option value="Lucknow">Lucknow</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Booking */}
        <Card>
          <CardHeader>
            <CardTitle>4. Emergency Booking</CardTitle>
          </CardHeader>

          <CardContent className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-4">
              <input
                type="checkbox"
                checked={isEmergency}
                onChange={(e) => setIsEmergency(e.target.checked)}
                className="h-4 w-4"
              />

              <span className="font-medium">
                Mark this as an emergency booking
              </span>
            </label>

            <p className="text-sm text-gray-500">
              {subscriptionData?.subscription?.plan === "premium"
                ? "Premium emergency bookings receive high priority."
                : "Eligible emergency bookings receive a 10% discount."}
            </p>
          </CardContent>
        </Card>

        {/* Confirmation */}
        <Card>
          <CardHeader>
            <CardTitle>5. Confirm Booking</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {selectedService && (
              <div className="rounded-lg border bg-white p-4">
                <p>
                  <span className="text-gray-500">Service: </span>
                  <strong>{selectedService.name}</strong>
                </p>

                <p className="mt-2">
                  <span className="text-gray-500">Date: </span>
                  <strong>{selectedDate}</strong>
                </p>

                <p className="mt-2">
                  <span className="text-gray-500">Time: </span>
                  <strong>{selectedSlot || "Not selected"}</strong>
                </p>

                <p className="mt-2">
                  <span className="text-gray-500">Price: </span>
                  <strong>₹{selectedService.basePrice}</strong>
                </p>
              </div>
            )}

            {message && (
              <p className="rounded-md bg-gray-100 p-3 text-sm">
                {message}
              </p>
            )}

            {bookingResult && (
              <div className="space-y-2 rounded-lg border border-green-200 bg-green-50 p-4">
                <p className="font-semibold text-green-700">
                  Booking Confirmed Successfully!
                </p>

                <p className="text-sm">
                  Booking ID: {bookingResult.booking._id}
                </p>

                <p className="text-sm">
                  Booking Status: {bookingResult.booking.status}
                </p>

                <p className="text-sm">
                  Priority: {bookingResult.booking.priority}
                </p>

                <div className="border-t pt-2 text-sm">
                  <p>
                    Service Price: ₹
                    {bookingResult.pricing?.servicePrice}
                  </p>
                  <p>
                    Emergency Discount: ₹
                    {bookingResult.pricing?.emergencyDiscountAmount}
                  </p>
                  <p className="font-bold">
                    Final Amount: ₹
                    {bookingResult.pricing?.finalAmount}
                  </p>
                </div>
              </div>
            )}

            <Button
              block
              disabled={
                processing ||
                !selectedService ||
                !selectedSlot ||
                !address.trim() ||
                slotsLoading
              }
              onClick={handleCreateBooking}
            >
              {processing ? "Creating Booking..." : "Confirm Booking"}
            </Button>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

export default Booking;
