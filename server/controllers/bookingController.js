
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Service from "../models/Service.js";
import Subscription from "../models/Subscription.js";
import Plan from "../models/Plan.js";
import Professional from "../models/Professional.js";

const IST_OFFSET = "+05:30";
const IST_MINUTES = 330;

const BOOKING_SLOTS = Array.from({ length: 9 }, (_, index) => {
  const start = String(index + 9).padStart(2, "0");
  const end = String(index + 10).padStart(2, "0");

  return `${start}:00-${end}:00`;
});

const parseBookingDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  const [year, month, day] = date.split("-").map(Number);
  const validationDate = new Date(Date.UTC(year, month - 1, day));

  if (
    validationDate.getUTCFullYear() !== year ||
    validationDate.getUTCMonth() !== month - 1 ||
    validationDate.getUTCDate() !== day
  ) {
    return null;
  }

  return new Date(`${date}T00:00:00${IST_OFFSET}`);
};

const getSlotStart = (date, timeSlot) => {
  const startTime = timeSlot.split("-")[0];
  return new Date(`${date}T${startTime}:00${IST_OFFSET}`);
};

const getEntitlementPeriod = (period, subscription, bookingDate) => {
  if (period === "cycle") {
    return {
      start: subscription.startDate,
      end: subscription.endDate,
    };
  }

  const istDate = new Date(
    bookingDate.getTime() + IST_MINUTES * 60 * 1000
  );

  const year = istDate.getUTCFullYear();
  const month = istDate.getUTCMonth();

  const monthStart = new Date(
    Date.UTC(year, month, 1) - IST_MINUTES * 60 * 1000
  );

  const nextMonth = new Date(
    Date.UTC(year, month + 1, 1) - IST_MINUTES * 60 * 1000
  );

  return {
    start: new Date(
      Math.max(monthStart.getTime(), subscription.startDate.getTime())
    ),
    end: new Date(
      Math.min(nextMonth.getTime(), subscription.endDate.getTime())
    ),
  };
};

// Get all five active services
export const getServices = async (req, res, next) => {
  try {
    const services = await Service.find({
      isActive: true,
    })
      .select("name description category basePrice image")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    next(error);
  }
};

// Get available booking time slots
export const getBookingSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    const bookingDate = parseBookingDate(date);

    if (!bookingDate) {
      return res.status(400).json({
        success: false,
        message: "A valid date in YYYY-MM-DD format is required",
      });
    }

    const now = new Date();

    const todayIST = new Date(
      now.getTime() + IST_MINUTES * 60 * 1000
    );

    const todayStart = new Date(
      Date.UTC(
        todayIST.getUTCFullYear(),
        todayIST.getUTCMonth(),
        todayIST.getUTCDate()
      ) - IST_MINUTES * 60 * 1000
    );

    if (bookingDate < todayStart) {
      return res.status(400).json({
        success: false,
        message: "Past dates cannot be selected",
      });
    }

    const slots = BOOKING_SLOTS.filter(
      (slot) => getSlotStart(date, slot) > now
    );

    return res.status(200).json({
      success: true,
      date,
      timezone: "Asia/Kolkata",
      slots,
      message: "Booking time slots fetched successfully",
    });
  } catch (error) {
    next(error);
  }
};

// Create subscription-based booking with professional auto-assignment
export const createBooking = async (req, res, next) => {
  try {
    const {
      serviceId,
      bookingDate,
      timeSlot,
      address,
      city,
      isEmergency = false,
    } = req.body;

    if (
      !serviceId ||
      !bookingDate ||
      !timeSlot ||
      !address ||
      !city
    ) {
      return res.status(400).json({
        success: false,
        message: "All required booking details must be provided",
      });
    }

    if (req.user.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customers can create bookings",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID",
      });
    }

    if (!BOOKING_SLOTS.includes(timeSlot)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking time slot",
      });
    }

    if (!["Delhi", "Agra", "Lucknow"].includes(city)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service city",
      });
    }

    if (typeof isEmergency !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Emergency flag must be true or false",
      });
    }

    if (typeof address !== "string" || !address.trim()) {
      return res.status(400).json({
        success: false,
        message: "A valid service address is required",
      });
    }

    const parsedDate = parseBookingDate(bookingDate);

    if (!parsedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking date. Use YYYY-MM-DD format",
      });
    }

    const slotStart = getSlotStart(bookingDate, timeSlot);

    if (slotStart <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Please select a future booking time slot",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      isActive: true,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Selected service is not available",
      });
    }

    const now = new Date();

    const subscription = await Subscription.findOne({
      user: req.user._id,
      status: "active",
      startDate: { $lte: now },
      endDate: { $gt: now },
    });

    if (!subscription) {
      return res.status(403).json({
        success: false,
        message: "An active subscription is required to book a service",
      });
    }

    if (
      slotStart < subscription.startDate ||
      slotStart >= subscription.endDate
    ) {
      return res.status(403).json({
        success: false,
        message: "Booking time must fall within your subscription period",
      });
    }

    const planDetails = await Plan.findOne({
      plan: subscription.plan,
      billingPeriod: subscription.billingPeriod,
      isActive: true,
    });

    if (!planDetails) {
      return res.status(404).json({
        success: false,
        message: "Subscription plan details not found",
      });
    }

    const { start, end } = getEntitlementPeriod(
      planDetails.entitlements.period,
      subscription,
      parsedDate
    );

    const existingBookings = await Booking.find({
      customer: req.user._id,
      subscription: subscription._id,
      bookingDate: {
        $gte: start,
        $lt: end,
      },
      status: { $ne: "cancelled" },
    }).populate("service", "category");

    const categoryUsage = existingBookings.filter(
      (booking) => booking.service?.category === service.category
    ).length;

    const fairUseCap = planDetails.entitlements.fairUseCap || {};
    const planLimit = planDetails.entitlements.limit;

    const categoryLimit =
      fairUseCap[service.category] ??
      (typeof planLimit === "object" && planLimit !== null
        ? planLimit[service.category]
        : undefined);

    const totalLimit =
      typeof planLimit === "number" ? planLimit : null;

    if (
      categoryLimit !== undefined &&
      categoryLimit !== null &&
      categoryUsage >= Number(categoryLimit)
    ) {
      return res.status(403).json({
        success: false,
        message: `Your ${service.category} booking limit of ${categoryLimit} has been reached for this period`,
      });
    }

    if (
      totalLimit !== null &&
      existingBookings.length >= totalLimit
    ) {
      return res.status(403).json({
        success: false,
        message: `Your subscription booking limit of ${totalLimit} has been reached`,
      });
    }

    // Emergency discount and priority
    const servicePrice = service.basePrice;

    let emergencyDiscountPercent = 0;
    let priority = "normal";

    if (isEmergency) {
      if (subscription.plan === "premium") {
        priority = "high";
      } else {
        emergencyDiscountPercent = 10;
      }
    }

    const emergencyDiscountAmount = Number(
      (servicePrice * emergencyDiscountPercent / 100).toFixed(2)
    );

    const finalAmount = Number(
      (servicePrice - emergencyDiscountAmount).toFixed(2)
    );

    // AC and Appliance bookings go to Electrical professionals
    const professionalCategory = ["ac", "appliance"].includes(
      service.category
    )
      ? "electrical"
      : service.category;

    // Find approved and available professionals in the same city
    const professionals = await Professional.find({
      city,
      serviceCategories: professionalCategory,
      isAvailable: true,
      isVerified: true,
    }).sort({
      totalJobs: 1,
      rating: -1,
    });

    // Exclude professionals already booked for this exact slot
    let assignedProfessional = null;

    if (professionals.length > 0) {
      const professionalUserIds = professionals.map(
        (professional) => professional.user
      );

      const occupiedBookings = await Booking.find({
        professional: { $in: professionalUserIds },
        bookingDate: parsedDate,
        timeSlot,
        status: { $ne: "cancelled" },
      }).select("professional");

      const occupiedIds = new Set(
        occupiedBookings.map((booking) =>
          booking.professional.toString()
        )
      );

      assignedProfessional = professionals.find(
        (professional) =>
          !occupiedIds.has(professional.user.toString())
      ) || null;
    }

    const isAssigned = Boolean(assignedProfessional);

    const initialStatus = isAssigned ? "assigned" : "pending";

    const booking = await Booking.create({
      customer: req.user._id,
      service: service._id,
      professional: assignedProfessional?.user || null,
      subscription: subscription._id,
      bookingDate: parsedDate,
      timeSlot,
      address: address.trim(),
      city,
      isEmergency,
      priority,
      servicePrice,
      emergencyDiscountPercent,
      emergencyDiscountAmount,
      finalAmount,
      status: initialStatus,

      // Initial booking status history
      statusHistory: [
        {
          status: initialStatus,
          note: isAssigned
            ? "Booking created and professional assigned"
            : "Booking created and awaiting professional assignment",
          changedAt: new Date(),
        },
      ],
    });

    // Increment assigned professional's total jobs
    if (assignedProfessional) {
      try {
        await Professional.updateOne(
          { _id: assignedProfessional._id },
          { $inc: { totalJobs: 1 } }
        );
      } catch (counterError) {
        console.error(
          "Professional job counter update failed:",
          counterError.message
        );
      }
    }

    // Update subscription category usage
    subscription.usage.set(
      service.category,
      categoryUsage + 1
    );

    await subscription.save();

    return res.status(201).json({
      success: true,
      message: isAssigned
        ? "Booking created and professional assigned successfully"
        : "Booking created successfully. No matching professional is currently available; booking remains pending.",
      booking,
      assignment: {
        status: isAssigned ? "assigned" : "pending",
        professionalId: assignedProfessional?.user || null,
        serviceCategory: professionalCategory,
      },
      pricing: {
        servicePrice,
        emergencyDiscountPercent,
        emergencyDiscountAmount,
        finalAmount,
      },
      usage: {
        category: service.category,
        used: categoryUsage + 1,
        limit: categoryLimit ?? null,
        period: planDetails.entitlements.period,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get booking details for the logged-in user
export const getBookingDetails = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    let filter = { _id: bookingId };

    if (req.user.role === "customer") {
      filter.customer = req.user._id;
    } else if (req.user.role === "professional") {
      filter.professional = req.user._id;
    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view this booking",
      });
    }

    const booking = await Booking.findOne(filter)
      .populate("customer", "name email phone")
      .populate("professional", "name phone")
      .populate("service", "name description category basePrice image")
      .populate("subscription", "plan billingPeriod status");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const updateBookingStatus = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const { status, note = "" } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "assigned",
      "in-progress",
      "completed",
      "cancelled",
    ];

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status",
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const isAdmin = req.user.role === "admin";

    const isAssignedProfessional =
      req.user.role === "professional" &&
      booking.professional?.toString() === req.user._id.toString();

    if (!isAdmin && !isAssignedProfessional) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this booking",
      });
    }

    const transitions = {
      pending: ["confirmed", "assigned", "cancelled"],
      confirmed: ["assigned", "cancelled"],
      assigned: ["in-progress", "cancelled"],
      "in-progress": ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    };

    if (!transitions[booking.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change booking from ${booking.status} to ${status}`,
      });
    }

    if (
      isAssignedProfessional &&
      !["in-progress", "completed"].includes(status)
    ) {
      return res.status(403).json({
        success: false,
        message: "Professionals can only update service progress",
      });
    }

    booking.status = status;

    booking.statusHistory.push({
      status,
      note: note.trim() || `Booking status updated to ${status}`,
      changedAt: new Date(),
    });

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking status updated successfully",
      booking,
    });
  } catch (error) {
    next(error);
  }
};
