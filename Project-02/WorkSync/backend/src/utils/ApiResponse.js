class ApiResponse {
  constructor(statusCode, data = null, message = "Request successful!") {
    this.success = statusCode >= 200 && statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }
}

export default ApiResponse;
