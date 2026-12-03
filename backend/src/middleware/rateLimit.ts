import { Request, Response, NextFunction } from "express";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function clientKey(req: Request) {
  const fwd = req.headers["x-forwarded-for"];
  const ip =
    typeof fwd === "string" ? fwd.split(",")[0]?.trim() : req.socket.remoteAddress || "unknown";
  return `${req.path}:${ip}`;
}

/** Simple in-memory limiter (per instance). Good enough for login + public inquiry spam. */
export function rateLimit(opts: { windowMs: number; max: number; message?: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = clientKey(req);
    const now = Date.now();
    let row = buckets.get(key);
    if (!row || now >= row.resetAt) {
      row = { count: 0, resetAt: now + opts.windowMs };
      buckets.set(key, row);
    }
    row.count += 1;
    if (row.count > opts.max) {
      res.status(429).json({
        error: opts.message || "Too many requests — try again in a minute.",
      });
      return;
    }
    next();
  };
}