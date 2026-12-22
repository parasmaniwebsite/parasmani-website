import express from "express";
import cors from "cors";
import multer from "multer";
import { resolveTrustProxy } from "./utils/trustProxy.js";
import helmet from "helmet";

import connectDB from "./utils/db.js";

import authRoutes from "./routes/authRoute.js";
import pushRoute from "./routes/pushRoute.js";
import testRoute from "./routes/testRoute.js";
import contactRoute from "./routes/contactRoute.js";
import blogRoute from "./routes/blogRoute.js";
import categoryRoutes from "./routes/categoryRoute.js";
import siteContentRoute from "./routes/siteContentRoute.js";

const app = express();

// Standard API security headers (nosniff, no x-powered-by, HSTS, etc.). CSP is
// off here: the API serves JSON only, and the site's CSP lives in the
// frontend's vercel.json.
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Rate limiting keys on req.ip, which is the proxy's address unless Express is
// told how many hops to trust. See utils/trustProxy.js: TRUST_PROXY if set,
// otherwise 1 on Vercel, otherwise none. Never `true` — a client could then
// spoof X-Forwarded-For and sidestep every limit.
app.set("trust proxy", resolveTrustProxy());

app.use(cors( {
    // ALLOWED_ORIGINS (comma-separated) is for test copies only: set it on
    // Vercel's Preview environment, never on Production.
    origin : [
        'http://localhost:5173',
        'https://www.parasmanicopper.com',
        "https://parasmanicopper.com",
        ...(process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean),
    ]
}));

// Bounded so an oversized body cannot be used to exhaust memory.
app.use(express.json({ limit: "100kb" }));

// Routes
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
    })
})

/**
 * Every /api route needs the database, so the connection is established here
 * rather than at boot. On a serverless host app.listen() never runs, so a
 * connection opened only in server.js would never exist and every query would
 * buffer until it timed out. connectDB caches, so this is a no-op once warm.
 *
 * /health deliberately sits above this: it stays a pure liveness check that
 * answers even when the database is unreachable.
 */
app.use("/api", async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error("Database connection failed:", error.message);
        res.status(503).json({
            success: false,
            message: "Database unavailable. Please try again shortly.",
        });
    }
});

app.use("/api/auth", authRoutes);

app.use("/api/contact", contactRoute);

app.use("/api/blog", blogRoute);

app.use("/api/category", categoryRoutes);

app.use("/api/content", siteContentRoute);

app.use("/api/push", pushRoute);

// Static Folder
app.use("/uploads", express.static("src/uploads"));

// Upload problems (too big, wrong type) are the sender's fault: answer 400 with
// a readable reason. Anything else that reaches here is unexpected; log it and
// keep internals out of the response.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Image is too large. Maximum size is 5 MB."
        : err.message || "Invalid upload.";
    return res.status(400).json({ success: false, message });
  }

  if (err?.type === "entity.too.large" || err?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid request." });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
});

export default app;
