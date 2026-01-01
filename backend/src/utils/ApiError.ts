/**
 * Custom API Error Class
 * Untuk handling error dengan status code dan message yang konsisten
 */

export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintain proper stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Bad Request (400)
   */
  static badRequest(message: string): ApiError {
    return new ApiError(400, message);
  }

  /**
   * Unauthorized (401)
   */
  static unauthorized(message: string = 'Unauthorized'): ApiError {
    return new ApiError(401, message);
  }

  /**
   * Forbidden (403)
   */
  static forbidden(message: string = 'Forbidden'): ApiError {
    return new ApiError(403, message);
  }

  /**
   * Not Found (404)
   */
  static notFound(message: string = 'Resource not found'): ApiError {
    return new ApiError(404, message);
  }

  /**
   * Conflict (409)
   */
  static conflict(message: string): ApiError {
    return new ApiError(409, message);
  }

  /**
   * Internal Server Error (500)
   */
  static internal(message: string = 'Internal server error'): ApiError {
    return new ApiError(500, message, false);
  }
}
