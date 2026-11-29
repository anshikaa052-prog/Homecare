
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Checkout from "@/pages/Checkout";
import PaymentHistory from "@/pages/PaymentHistory";
import MySubscription from "@/pages/MySubscription";
import Booking from "@/pages/Booking";
import BookingDetails from "@/pages/BookingDetails";
import ProtectedRoute from "@/components/ProtectedRoute";
import NotFound from "@/pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment-history" element={<PaymentHistory />} />
          <Route path="/my-subscription" element={<MySubscription />} />
          <Route path="/booking" element={<Booking />} />
          <Route
            path="/booking/:bookingId"
            element={<BookingDetails />}
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
