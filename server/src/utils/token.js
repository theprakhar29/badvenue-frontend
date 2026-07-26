import jwt from "jsonwebtoken";

export function signOrganizerToken(organizer) {
  return jwt.sign(
    { organizerId: organizer._id.toString(), email: organizer.email, name: organizer.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

export function signScannerToken(scannerLink) {
  return jwt.sign(
    { scannerLinkId: scannerLink._id.toString(), eventId: scannerLink.event.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "12h" } // just a session-length cap — real revocation is enforced via DB, not this expiry
  );
}

export const SESSION_COOKIE = "organizer_session";

export const SCANNER_SESSION_COOKIE = "scanner_session";

export const scannerCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 12 * 60 * 60 * 1000, // 12 hours
};

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};
