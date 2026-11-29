
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import Subscription from "../models/Subscription.js";
import Plan from "../models/Plan.js";

const getSubscriptionDates = (billingPeriod) => {
  const startDate = new Date();
  const endDate = new Date(startDate);

  if (billingPeriod === "month") {
    endDate.setMonth(endDate.getMonth() + 1);
  } else if (billingPeriod === "quarter") {
    endDate.setMonth(endDate.getMonth() + 3);
  } else {
    endDate.setFullYear(endDate.getFullYear() + 1);
  }

  return { startDate, endDate };
};

const getInitialUsage = (selectedPlan) => {
  const usage = {};

  for (const category of Object.keys(
    selectedPlan.entitlements.fairUseCap || {}
  )) {
    usage[category] = 0;
  }

  return usage;
};

const getPaymentAmounts = (selectedPlan) => {
  const planAmount = selectedPlan.amount;
  const gst = Number((planAmount * 0.18).toFixed(2));
  const totalAmount = Number((planAmount + gst).toFixed(2));

  return { planAmount, gst, totalAmount };
};

export const createPayment = async (req, res, next) => {
  try {
    const {
      plan,
      billingPeriod,
      paymentMethod,
      paymentDetails,
      status,
    } = req.body;

    if (!plan || !billingPeriod || !paymentMethod || !status) {
      return res.status(400).json({
        success: false,
        message: "Required payment details are missing",
      });
    }

    if (!["upi", "card", "netbanking"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    if (!["successful", "failed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const selectedPlan = await Plan.findOne({
      plan,
      billingPeriod,
      isActive: true,
    });

    if (!selectedPlan) {
      return res.status(404).json({
        success: false,
        message: "Selected plan is not available",
      });
    }

    const { planAmount, gst, totalAmount } =
      getPaymentAmounts(selectedPlan);

    let subscription = null;

    if (status === "successful") {
      const existingSubscription = await Subscription.findOne({
        user: req.user._id,
        status: "active",
        endDate: { $gt: new Date() },
      });

      if (existingSubscription) {
        return res.status(409).json({
          success: false,
          message: "You already have an active subscription",
        });
      }

      const { startDate, endDate } = getSubscriptionDates(
        billingPeriod
      );

      subscription = await Subscription.create({
        user: req.user._id,
        plan: selectedPlan.plan,
        billingPeriod: selectedPlan.billingPeriod,
        amount: selectedPlan.amount,
        startDate,
        endDate,
        status: "active",
        usage: getInitialUsage(selectedPlan),
      });
    }

    const transactionId = `HC${Date.now()}${Math.floor(
      Math.random() * 1000
    )}`;

    const invoiceNumber =
      status === "successful" ? `INV-${Date.now()}` : undefined;

    const payment = await Payment.create({
      user: req.user._id,
      subscription: subscription?._id || null,
      plan: selectedPlan.plan,
      billingPeriod: selectedPlan.billingPeriod,
      planAmount,
      gst,
      totalAmount,
      paymentMethod,
      paymentDetails: paymentDetails || "",
      status,
      transactionId,
      invoiceNumber,
    });

    return res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      payment,
      subscription,
    });
  } catch (error) {
    next(error);
  }
};

// Upgrade or downgrade an existing subscription
export const changeSubscription = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const {
      plan,
      billingPeriod,
      paymentMethod,
      paymentDetails,
      status,
    } = req.body;

    if (!plan || !billingPeriod || !paymentMethod || !status) {
      return res.status(400).json({
        success: false,
        message: "Required payment details are missing",
      });
    }

    if (!["upi", "card", "netbanking"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    if (!["successful", "failed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status",
      });
    }

    const existingSubscription = await Subscription.findOne({
      user: req.user._id,
      status: "active",
      endDate: { $gt: new Date() },
    });

    if (!existingSubscription) {
      return res.status(404).json({
        success: false,
        message: "No active subscription found",
      });
    }

    const selectedPlan = await Plan.findOne({
      plan,
      billingPeriod,
      isActive: true,
    });

    if (!selectedPlan) {
      return res.status(404).json({
        success: false,
        message: "Selected plan is not available",
      });
    }

    if (
      existingSubscription.plan === plan &&
      existingSubscription.billingPeriod === billingPeriod
    ) {
      return res.status(400).json({
        success: false,
        message: "You are already subscribed to this plan",
      });
    }

    const { planAmount, gst, totalAmount } =
      getPaymentAmounts(selectedPlan);

    const transactionId = `HC${Date.now()}${Math.floor(
      Math.random() * 1000
    )}`;

    const invoiceNumber =
      status === "successful" ? `INV-${Date.now()}` : undefined;

    let payment;
    let newSubscription = null;

    // Failed payment: save history, keep old subscription unchanged
    if (status === "failed") {
      payment = await Payment.create({
        user: req.user._id,
        subscription: null,
        plan: selectedPlan.plan,
        billingPeriod: selectedPlan.billingPeriod,
        planAmount,
        gst,
        totalAmount,
        paymentMethod,
        paymentDetails: paymentDetails || "",
        status,
        transactionId,
      });

      return res.status(201).json({
        success: true,
        message: "Payment failed. Your existing subscription remains active.",
        payment,
        subscription: existingSubscription,
      });
    }

    // Successful payment: replace subscription atomically
    await session.withTransaction(async () => {
      const { startDate, endDate } = getSubscriptionDates(
        billingPeriod
      );

      const createdSubscriptions = await Subscription.create(
        [
          {
            user: req.user._id,
            plan: selectedPlan.plan,
            billingPeriod: selectedPlan.billingPeriod,
            amount: selectedPlan.amount,
            startDate,
            endDate,
            status: "active",
            usage: getInitialUsage(selectedPlan),
          },
        ],
        { session }
      );

      newSubscription = createdSubscriptions[0];

      const updatedOldSubscription = await Subscription.updateOne(
        {
          _id: existingSubscription._id,
          user: req.user._id,
          status: "active",
        },
        {
          $set: { status: "cancelled" },
        },
        { session }
      );

      if (updatedOldSubscription.modifiedCount !== 1) {
        throw new Error(
          "Existing subscription could not be updated"
        );
      }

      const createdPayments = await Payment.create(
        [
          {
            user: req.user._id,
            subscription: newSubscription._id,
            plan: selectedPlan.plan,
            billingPeriod: selectedPlan.billingPeriod,
            planAmount,
            gst,
            totalAmount,
            paymentMethod,
            paymentDetails: paymentDetails || "",
            status: "successful",
            transactionId,
            invoiceNumber,
          },
        ],
        { session }
      );

      payment = createdPayments[0];
    });

    return res.status(200).json({
      success: true,
      message: "Subscription changed successfully",
      payment,
      previousSubscription: existingSubscription,
      subscription: newSubscription,
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

export const getPaymentHistory = async (req, res, next) => {
  try {
    const {
      status,
      paymentMethod,
      startDate,
      endDate,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = { user: req.user._id };

    if (status) filter.status = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));

    const totalPayments = await Payment.countDocuments(filter);

    const payments = await Payment.find(filter)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit)
      .populate("subscription", "plan billingPeriod status");

    return res.status(200).json({
      success: true,
      payments,
      pagination: {
        currentPage,
        totalPages: Math.ceil(totalPayments / pageLimit),
        totalPayments,
        limit: pageLimit,
      },
    });
  } catch (error) {
    next(error);
  }
};
