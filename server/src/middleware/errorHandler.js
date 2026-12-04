export function errorHandler(error, _request, response, _next) {
  const isClientError =
    error.expose === true &&
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500;
  const status = isClientError ? error.status : 500;

  if (status === 500) {
    console.error(error);
  }

  response.status(status).json({
    error: isClientError ? error.message : "Internal server error",
  });
}
