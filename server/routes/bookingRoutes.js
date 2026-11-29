
import express from "express";
import {
  getServices,
  getBookingSlots,
  createBooking,
  getBookingDetails,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/services", protect, getServices);

router.get("/slots", protect, getBookingSlots);

router.post("/", protect, createBooking);

// Get individual booking details
router.get("/:bookingId", protect, getBookingDetails);

export default router;
