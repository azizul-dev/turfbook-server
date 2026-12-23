// An error with an HTTP status code, e.g. throw new AppError(404, "Turf not found").
// The error handler turns it into a JSON response.
export default class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
