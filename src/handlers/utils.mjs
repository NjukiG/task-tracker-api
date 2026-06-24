// Shared utilities for all Lambda handlers
// CORS headers allow the API to be called from any frontend origin

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-filename",
};

// Build a standard response with CORS headers included
export const buildResponse = (statusCode, body) => {
  return {
    statusCode,
    headers: corsHeaders,
    body: JSON.stringify(body),
  };
};
