// Unknown URL: 404
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Every error ends here (Express 5 also sends errors from async functions here).
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  // MongoDB unique index broken, e.g. the same email twice or the same slot twice
  if (error.code === 11000) {
    return res.status(409).json({ message: "This already exists" });
  }
  // Bad id in the URL, e.g. /turfs/abc
  if (error.name === "CastError") {
    return res.status(400).json({ message: "Invalid id" });
  }

  const status = error.status || 500;
  if (status === 500) console.error(error); // only log unexpected errors
  res.status(status).json({ message: status === 500 ? "Something went wrong on the server" : error.message });
}
