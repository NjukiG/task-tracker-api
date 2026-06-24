// ConfirmForgotPassword Lambda Handler
// Resets the password using the code sent to email

import {
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { buildResponse } from "../utils.mjs";

const cognitoClient = new CognitoIdentityProviderClient({});
const CLIENT_ID = process.env.USER_POOL_CLIENT_ID;

export const lambdaHandler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    if (!body.email || !body.code || !body.newPassword) {
      return buildResponse(400, {
        message: "Email, verification code, and new password are required",
      });
    }

    // Confirm the password reset with the code
    const command = new ConfirmForgotPasswordCommand({
      ClientId: CLIENT_ID,
      Username: body.email,
      ConfirmationCode: body.code,
      Password: body.newPassword,
    });

    await cognitoClient.send(command);

    return buildResponse(200, {
      message:
        "Password reset successful. You can now sign in with your new password.",
    });
  } catch (error) {
    console.error("ConfirmForgotPassword Error:", error);

    if (error.name === "CodeMismatchException") {
      return buildResponse(400, { message: "Invalid verification code" });
    }
    if (error.name === "ExpiredCodeException") {
      return buildResponse(400, { message: "Verification code has expired" });
    }
    if (error.name === "InvalidPasswordException") {
      return buildResponse(400, { message: error.message });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
