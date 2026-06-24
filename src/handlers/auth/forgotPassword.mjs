// ForgotPassword Lambda Handler
// Sends a password reset code to the user's email

import {
  CognitoIdentityProviderClient,
  ForgotPasswordCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { buildResponse } from "../utils.mjs";

const cognitoClient = new CognitoIdentityProviderClient({});
const CLIENT_ID = process.env.USER_POOL_CLIENT_ID;

export const lambdaHandler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    if (!body.email) {
      return buildResponse(400, { message: "Email is required" });
    }

    // Cognito sends a reset code to the user's email
    const command = new ForgotPasswordCommand({
      ClientId: CLIENT_ID,
      Username: body.email,
    });

    await cognitoClient.send(command);

    return buildResponse(200, {
      message: "Password reset code sent to your email",
    });
  } catch (error) {
    console.error("ForgotPassword Error:", error);

    if (error.name === "UserNotFoundException") {
      // Don't reveal if user exists or not (security best practice)
      return buildResponse(200, {
        message: "If that email exists, a reset code was sent",
      });
    }
    if (error.name === "LimitExceededException") {
      return buildResponse(429, {
        message: "Too many attempts. Please try again later",
      });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
