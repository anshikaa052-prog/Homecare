
import express from "express";
import {
  getServices,
  getBookingSlots,
  createBooking,
  getBookingDetails,
  updateBookingStatus,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get available home services
router.get("/services", protect, getServices);

// Get available booking slots
router.get("/slots", protect, getBookingSlots);

// Create a new booking
router.post("/", protect, createBooking);

// Update booking status
router.patch("/:bookingId/status", protect, updateBookingStatus);

// Get individual booking details
router.get("/:bookingId", protect, getBookingDetails);

export default router;
