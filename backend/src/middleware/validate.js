/**
 * validate(schema) -> middleware that checks req.body with a zod schema and
 * replaces it with the parsed (trimmed, cleaned) value. Unknown keys are dropped.
 */
const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(result.error); // handled in errorHandler
  req.body = result.data;
  return next();
};

module.exports = validate;
