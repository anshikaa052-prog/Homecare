
import express from "express";
import {
  createSubscription,
  getMySubscription,
  cancelMySubscription,
} from "../controllers/subscriptionController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createSubscription);

router.get("/my-subscription", protect, getMySubscription);

router.delete("/my-subscription", protect, cancelMySubscription);

export default router;
