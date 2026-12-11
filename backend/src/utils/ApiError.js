/** An error with an HTTP status code. Thrown from controllers, sent by errorHandler. */
class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details; // e.g. { fieldKey: 'error message' }
  }
}

module.exports = ApiError;
