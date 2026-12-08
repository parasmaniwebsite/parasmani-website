/**
 * One place that turns an unexpected error into a response. Internals (stack
 * traces, Mongoose messages, field names) go to the server log only, never to
 * the client, so an attacker probing the API learns nothing about the code.
 *
 * Bad input that Mongoose rejects (a malformed id, a failed schema rule) is
 * the caller's mistake, not a server fault, so it is a 400.
 */
export const sendServerError = (res, error) => {
  if (error?.name === "CastError" || error?.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Invalid request." });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
  });
};
