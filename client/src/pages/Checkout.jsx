
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const plans = [
  { plan: "basic", billingPeriod: "month", name: "Basic", price: 499, duration: "Monthly" },
  { plan: "standard", billingPeriod: "month", name: "Standard", price: 999, duration: "Monthly" },
  { plan: "standard", billingPeriod: "quarter", name: "Standard", price: 2699, duration: "Quarterly" },
  { plan: "premium", billingPeriod: "year", name: "Premium", price: 9999, duration: "Yearly" },
];

const initialAddress = {
  name: "",
  phone: "",
  address: "",
  city: "",
  pincode: "",
};

const initialCard = {
  holderName: "",
  cardNumber: "",
  expiry: "",
  cvv: "",
};

const banks = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Punjab National Bank",
];

const paymentMethods = [
  { id: "upi", name: "UPI", description: "Pay using your UPI ID" },
  { id: "card", name: "Credit / Debit Card", description: "Pay using your card" },
  { id: "netbanking", name: "Net Banking", description: "Pay directly through your bank" },
];

function Checkout() {
  const [step, setStep] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [address, setAddress] = useState(initialAddress);

  const [paymentMethod, setPaymentMethod] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiError, setUpiError] = useState("");
  const [upiValidated, setUpiValidated] = useState(false);

  const [card, setCard] = useState(initialCard);
  const [cardError, setCardError] = useState("");
  const [cardValidated, setCardValidated] = useState(false);

  const [selectedBank, setSelectedBank] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentResult, setPaymentResult] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);

  const gst = selectedPlan ? selectedPlan.price * 0.18 : 0;
  const total = selectedPlan ? selectedPlan.price + gst : 0;

  const selectedPaymentName =
    paymentMethods.find((method) => method.id === paymentMethod)?.name || "";

  const paymentDetails =
    paymentMethod === "upi"
      ? upiId
      : paymentMethod === "card"
        ? `Card ending in ${card.cardNumber.slice(-4)}`
        : selectedBank;

  const handleAddressChange = (e) => {
    setAddress({ ...address, [e.target.name]: e.target.value });
  };

  const handleUpiChange = (e) => {
    setUpiId(e.target.value);
    setUpiValidated(false);
    setUpiError("");
  };

  const validateUpi = () => {
    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;

    if (!upiRegex.test(upiId.trim())) {
      setUpiError("Please enter a valid UPI ID.");
      setUpiValidated(false);
      return;
    }

    setUpiError("");
    setUpiValidated(true);
  };

  const handleCardChange = (e) => {
    const { name, value } = e.target;
    let updatedValue = value;

    if (name === "cardNumber") {
      updatedValue = value.replace(/\D/g, "").slice(0, 16);
    }

    if (name === "cvv") {
      updatedValue = value.replace(/\D/g, "").slice(0, 3);
    }

    if (name === "expiry") {
      const digits = value.replace(/\D/g, "").slice(0, 4);
      updatedValue =
        digits.length > 2
          ? `${digits.slice(0, 2)}/${digits.slice(2)}`
          : digits;
    }

    setCard({ ...card, [name]: updatedValue });
    setCardValidated(false);
    setCardError("");
  };

  const validateCard = () => {
    const nameRegex = /^[a-zA-Z ]+$/;
    const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;

    if (!nameRegex.test(card.holderName.trim())) {
      setCardError("Please enter a valid cardholder name.");
      return;
    }

    if (card.cardNumber.length !== 16) {
      setCardError("Card number must contain 16 digits.");
      return;
    }

    if (!expiryRegex.test(card.expiry)) {
      setCardError("Please enter expiry in MM/YY format.");
      return;
    }

    const [month, year] = card.expiry.split("/");
    const expiryDate = new Date(2000 + Number(year), Number(month));
    const currentDate = new Date();

    currentDate.setDate(1);
    currentDate.setHours(0, 0, 0, 0);

    if (expiryDate <= currentDate) {
      setCardError("Card has expired. Please enter a valid expiry date.");
      return;
    }

    if (card.cvv.length !== 3) {
      setCardError("CVV must contain 3 digits.");
      return;
    }

    setCardError("");
    setCardValidated(true);
  };

  const selectPaymentMethod = (method) => {
    setPaymentMethod(method);
    setUpiError("");
    setUpiValidated(false);
    setCardError("");
    setCardValidated(false);
    setSelectedBank("");
    setPaymentResult("");
  };

  const canContinuePayment =
    (paymentMethod === "upi" && upiValidated) ||
    (paymentMethod === "card" && cardValidated) ||
    (paymentMethod === "netbanking" && selectedBank !== "");

  const handleContinue = () => {
    if (step < 4) {
      setStep(step + 1);
      return;
    }

    if (step === 4 && canContinuePayment) {
      setIsProcessing(true);
      setPaymentResult("");

      setTimeout(() => {
        setTransactionId(`HC${Date.now()}`);
        setIsProcessing(false);
        setPaymentResult(simulateFailure ? "failed" : "success");
      }, 2000);
    }
  };

  const backToPayment = () => {
    setPaymentResult("");
    setTransactionId("");
    setSimulateFailure(false);
  };

  if (isProcessing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="space-y-5 py-12">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-primary" />
            <h2 className="text-2xl font-bold">Processing Payment...</h2>
            <p className="text-muted-foreground">
              Please wait while we process your dummy payment.
            </p>
            <p className="font-semibold">Amount: ₹{total.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentResult === "failed") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-4xl font-bold text-red-600">
              ✕
            </div>

            <CardTitle className="pt-3 text-2xl text-red-600">
              Payment Failed!
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Sorry, your dummy payment could not be completed.
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4 text-left">
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Payment Status</span>
                <span className="font-semibold text-red-600">Failed</span>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-semibold">
                  {selectedPlan.name} ({selectedPlan.duration})
                </span>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-semibold">{selectedPaymentName}</span>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="rounded-lg bg-red-50 p-4 text-left">
              <p className="font-semibold text-red-700">Failure Reason</p>
              <p className="mt-1 text-sm text-red-600">
                Your payment was declined in this demo simulation.
                Please try again.
              </p>
            </div>

            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">
                Dummy Transaction Reference
              </p>
              <p className="mt-1 break-all font-semibold">{transactionId}</p>
            </div>

            <p className="text-xs text-muted-foreground">
              This is a simulated failure. No real payment was attempted
              and no money was charged.
            </p>

            <Button className="w-full" onClick={backToPayment}>
              Retry Payment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentResult === "success") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-4xl font-bold text-green-600">
              ✓
            </div>

            <CardTitle className="pt-3 text-2xl">
              Payment Successful!
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              Your dummy payment was completed successfully.
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="rounded-lg border p-4 text-left">
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Payment Status</span>
                <span className="font-semibold text-green-600">Successful</span>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-semibold">
                  {selectedPlan.name} ({selectedPlan.duration})
                </span>
              </div>

              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-semibold">{selectedPaymentName}</span>
              </div>

              <div className="flex justify-between gap-3 py-2">
                <span className="text-muted-foreground">Payment Details</span>
                <span className="text-right font-semibold">{paymentDetails}</span>
              </div>

              <div className="flex justify-between border-t py-3">
                <span className="font-semibold">Total Amount</span>
                <span className="font-bold">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-sm text-muted-foreground">
                Dummy Transaction ID
              </p>
              <p className="mt-1 break-all font-semibold">{transactionId}</p>
            </div>

            <p className="text-xs text-muted-foreground">
              This is a payment simulation only. No real money was charged
              and no subscription has been activated.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-center text-3xl font-bold">Checkout</h1>

        <p className="mb-8 text-center text-muted-foreground">
          Complete your subscription purchase
        </p>

        <div className="mb-8 flex justify-between gap-2 text-sm">
          {["Plan", "Address", "Review", "Payment"].map((item, index) => (
            <div
              key={item}
              className={`flex-1 border-b-2 pb-2 text-center ${
                step >= index + 1
                  ? "border-primary font-semibold text-primary"
                  : "border-muted text-muted-foreground"
              }`}
            >
              {index + 1}. {item}
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 && "Select Your Plan"}
              {step === 2 && "Service Address"}
              {step === 3 && "Review Your Order"}
              {step === 4 && "Choose Payment Method"}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">
            {step === 1 && (
              <div className="space-y-3">
                {plans.map((plan) => (
                  <button
                    key={`${plan.plan}-${plan.billingPeriod}`}
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                    className={`w-full rounded-lg border p-4 text-left transition ${
                      selectedPlan === plan
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="font-semibold">{plan.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {plan.duration}
                        </p>
                      </div>
                      <p className="font-bold">₹{plan.price}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <input
                  name="name"
                  value={address.name}
                  onChange={handleAddressChange}
                  placeholder="Full Name"
                  className="w-full rounded-md border bg-background p-3"
                />

                <input
                  name="phone"
                  value={address.phone}
                  onChange={handleAddressChange}
                  placeholder="Phone Number"
                  maxLength={10}
                  className="w-full rounded-md border bg-background p-3"
                />

                <textarea
                  name="address"
                  value={address.address}
                  onChange={handleAddressChange}
                  placeholder="Complete Address"
                  className="w-full rounded-md border bg-background p-3"
                  rows={3}
                />

                <select
                  name="city"
                  value={address.city}
                  onChange={handleAddressChange}
                  className="w-full rounded-md border bg-background p-3"
                >
                  <option value="">Select City</option>
                  <option value="Delhi">Delhi</option>
                  <option value="Agra">Agra</option>
                  <option value="Lucknow">Lucknow</option>
                </select>

                <input
                  name="pincode"
                  value={address.pincode}
                  onChange={handleAddressChange}
                  placeholder="Pincode"
                  maxLength={6}
                  className="w-full rounded-md border bg-background p-3"
                />
              </div>
            )}

            {step === 3 && selectedPlan && (
              <div className="space-y-4">
                <div className="rounded-lg border p-4">
                  <h3 className="mb-3 font-semibold">Selected Plan</h3>
                  <div className="flex justify-between">
                    <span>{selectedPlan.name} ({selectedPlan.duration})</span>
                    <span>₹{selectedPlan.price}</span>
                  </div>
                </div>

                <div className="rounded-lg border p-4">
                  <h3 className="mb-3 font-semibold">Service Address</h3>
                  <p>{address.name}</p>
                  <p>{address.phone}</p>
                  <p>{address.address}</p>
                  <p>{address.city} - {address.pincode}</p>
                </div>

                <div className="space-y-2 rounded-lg border p-4">
                  <div className="flex justify-between">
                    <span>Plan Price</span>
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
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div className="rounded-lg border bg-muted/30 p-4">
                  <div className="flex justify-between">
                    <span className="font-medium">{selectedPlan?.name} Plan</span>
                    <span>₹{selectedPlan?.price}</span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                    <span>Including GST</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>

                  <div className="mt-3 flex justify-between border-t pt-3 font-bold">
                    <span>Payable Amount</span>
                    <span>₹{total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => selectPaymentMethod(method.id)}
                      className={`w-full rounded-lg border p-4 text-left ${
                        paymentMethod === method.id
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <p className="font-semibold">{method.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {method.description}
                      </p>
                    </button>
                  ))}
                </div>

                {paymentMethod === "upi" && (
                  <div className="space-y-3 rounded-lg border p-4">
                    <h3 className="font-semibold">Enter UPI ID</h3>

                    <input
                      value={upiId}
                      onChange={handleUpiChange}
                      placeholder="example@upi"
                      className="w-full rounded-md border bg-background p-3"
                    />

                    {upiError && (
                      <p className="text-sm text-red-500">{upiError}</p>
                    )}

                    {upiValidated && (
                      <p className="text-sm text-green-600">
                        UPI ID validated successfully.
                      </p>
                    )}

                    <Button type="button" onClick={validateUpi} className="w-full">
                      Verify UPI ID
                    </Button>
                  </div>
                )}

                {paymentMethod === "card" && (
                  <div className="space-y-3 rounded-lg border p-4">
                    <h3 className="font-semibold">Card Details</h3>

                    <input
                      name="holderName"
                      value={card.holderName}
                      onChange={handleCardChange}
                      placeholder="Cardholder Name"
                      className="w-full rounded-md border bg-background p-3"
                    />

                    <input
                      name="cardNumber"
                      value={card.cardNumber}
                      onChange={handleCardChange}
                      placeholder="16-digit Card Number"
                      inputMode="numeric"
                      className="w-full rounded-md border bg-background p-3"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        name="expiry"
                        value={card.expiry}
                        onChange={handleCardChange}
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full rounded-md border bg-background p-3"
                      />

                      <input
                        name="cvv"
                        type="password"
                        value={card.cvv}
                        onChange={handleCardChange}
                        placeholder="CVV"
                        maxLength={3}
                        autoComplete="off"
                        className="w-full rounded-md border bg-background p-3"
                      />
                    </div>

                    {cardError && (
                      <p className="text-sm text-red-500">{cardError}</p>
                    )}

                    {cardValidated && (
                      <p className="text-sm text-green-600">
                        Card details validated successfully.
                      </p>
                    )}

                    <Button
                      type="button"
                      onClick={validateCard}
                      className="w-full"
                    >
                      Validate Card
                    </Button>
                  </div>
                )}

                {paymentMethod === "netbanking" && (
                  <div className="space-y-3 rounded-lg border p-4">
                    <h3 className="font-semibold">Select Your Bank</h3>

                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="w-full rounded-md border bg-background p-3"
                    >
                      <option value="">Choose a bank</option>
                      {banks.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>

                    {selectedBank && (
                      <p className="text-sm text-green-600">
                        {selectedBank} selected successfully.
                      </p>
                    )}
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 text-sm">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>
                    <span className="block font-semibold">
                      Simulate Payment Failure
                    </span>
                    <span className="text-muted-foreground">
                      Demo option to test the payment failure screen.
                    </span>
                  </span>
                </label>

                <p className="text-xs text-muted-foreground">
                  Dummy payment only. No real transaction will be processed.
                  Do not enter real card details.
                </p>
              </div>
            )}

            <div className="flex justify-between gap-3 pt-4">
              {step > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(step - 1)}
                >
                  Back
                </Button>
              )}

              {step < 4 && (
                <Button
                  type="button"
                  className="ml-auto"
                  disabled={
                    (step === 1 && !selectedPlan) ||
                    (step === 2 &&
                      (!address.name.trim() ||
                        !/^\d{10}$/.test(address.phone) ||
                        !address.address.trim() ||
                        !address.city ||
                        !/^\d{6}$/.test(address.pincode))) ||
                    (step === 3 && !selectedPlan)
                  }
                  onClick={handleContinue}
                >
                  Continue
                </Button>
              )}

              {step === 4 && (
                <Button
                  type="button"
                  className="ml-auto"
                  disabled={!canContinuePayment}
                  onClick={handleContinue}
                >
                  Pay ₹{total.toFixed(2)}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Checkout;
