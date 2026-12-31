import "dotenv/config";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { authRouter } from "./auth/auth.routes";
import { profileRouter } from "./profiles/profile.routes";
import { storageRouter } from "./storage/storage.routes";
import { orderRouter } from "./orders/order.routes";
import { postRouter } from "./posts/post.routes";
import { connectionRouter } from "./connections/connection.routes";
import { activityRouter } from "./activity/activity.routes";

function getFrontendOrigin(): string {
  const configuredOrigin = process.env.FRONTEND_ORIGIN ?? process.env.FRONTEND_URL;
  if (!configuredOrigin) return "http://localhost:3000";

  try {
    return new URL(configuredOrigin).origin;
  } catch {
    throw new Error("FRONTEND_ORIGIN or FRONTEND_URL must be a valid URL");
  }
}

export const app = express();

app.use(helmet());
app.use(
  cors({
    origin: getFrontendOrigin(),
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use(morgan("dev"));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use(
  "/api/storage",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  storageRouter,
);

app.use("/api/profiles", profileRouter);

app.use("/api/auth", authRouter);

app.use("/api/orders", orderRouter);
app.use("/api/posts", postRouter);
app.use("/api/connections", connectionRouter);
app.use("/api/activity", activityRouter);

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({ error: "Request body must be valid JSON" });
    return;
  }

  if (
    error &&
    typeof error === "object" &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    response.status(413).json({ error: "Image must be 5 MB or smaller" });
    return;
  }

  console.error("Unhandled request error", error);
  response.status(500).json({ error: "Internal server error" });
};

app.use(errorHandler);
