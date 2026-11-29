
import express from "express";
import {
  createPayment,
  changeSubscription,
  getPaymentHistory,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createPayment);

// Upgrade or downgrade subscription
router.post("/change-subscription", protect, changeSubscription);

router.get("/history", protect, getPaymentHistory);

export default router;
