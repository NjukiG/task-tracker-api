// ConfirmSignUp Lambda Handler
// Verifies a user's email with the code sent by Cognito

import {
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { buildResponse } from "../utils.mjs";

const cognitoClient = new CognitoIdentityProviderClient({});
const CLIENT_ID = process.env.USER_POOL_CLIENT_ID;

export const lambdaHandler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    // Validate required fields
    if (!body.email || !body.code) {
      return buildResponse(400, {
        message: "Email and verification code are required",
      });
    }

    // Call Cognito to confirm the sign up
    const command = new ConfirmSignUpCommand({
      ClientId: CLIENT_ID,
      Username: body.email,
      ConfirmationCode: body.code,
    });

    await cognitoClient.send(command);

    return buildResponse(200, {
      message: "Email verified successfully. You can now sign in.",
    });
  } catch (error) {
    console.error("ConfirmSignUp Error:", error);

    if (error.name === "CodeMismatchException") {
      return buildResponse(400, { message: "Invalid verification code" });
    }
    if (error.name === "ExpiredCodeException") {
      return buildResponse(400, { message: "Verification code has expired" });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
