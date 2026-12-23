import AppError from "../utils/AppError.js";

// Checks req.body with a zod schema before the controller runs.
// Bad data never reaches the database. The cleaned data replaces req.body,
// so extra fields (e.g. "role": "admin" sent by a hacker) are dropped.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      throw new AppError(400, result.error.issues[0].message);
    }
    req.body = result.data;
    next();
  };
}
