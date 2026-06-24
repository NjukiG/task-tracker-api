// ChangePassword Lambda Handler
// Changes password for an authenticated user (requires valid access token)

import {
  CognitoIdentityProviderClient,
  ChangePasswordCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { buildResponse } from "../utils.mjs";

const cognitoClient = new CognitoIdentityProviderClient({});

export const lambdaHandler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    if (!body.previousPassword || !body.newPassword) {
      return buildResponse(400, {
        message: "Previous password and new password are required",
      });
    }

    // The access token comes from the Authorization header
    // API Gateway passes it through after validating with Cognito
    const accessToken = event.headers["Authorization"].replace("Bearer ", "");

    const command = new ChangePasswordCommand({
      PreviousPassword: body.previousPassword,
      ProposedPassword: body.newPassword,
      AccessToken: accessToken,
    });

    await cognitoClient.send(command);

    return buildResponse(200, { message: "Password changed successfully" });
  } catch (error) {
    console.error("ChangePassword Error:", error);

    if (error.name === "NotAuthorizedException") {
      return buildResponse(401, { message: "Current password is incorrect" });
    }
    if (error.name === "InvalidPasswordException") {
      return buildResponse(400, { message: error.message });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
