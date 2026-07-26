import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes.js";
import eventRoutes from "./routes/event.routes.js";
import publicRoutes from "./routes/public.routes.js";
import scannerRoutes from "./routes/scanner.routes.js";
import { razorpayWebhook } from "./controllers/payment.controller.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );

  // Every HTTP request, one line each — method, path, status, response time.
  app.use(morgan("[:date[iso]] [HTTP    ] :method :url :status :response-time ms"));

  // IMPORTANT: the Razorpay webhook needs the raw request body to verify its
  // signature (HMAC over the exact bytes Razorpay sent). It must be
  // registered BEFORE express.json() below — once the JSON parser runs,
  // the raw bytes are gone and signature verification would always fail.
  app.post(
    "/api/public/payments/webhook",
    express.raw({ type: "application/json" }),
    razorpayWebhook
  );

  app.use(express.json());
  app.use(cookieParser());
  app.use("/uploads", express.static("uploads"));

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventRoutes);
  app.use("/api/public", publicRoutes);
  app.use("/api/scanner", scannerRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
