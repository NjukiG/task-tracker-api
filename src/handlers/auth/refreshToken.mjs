// RefreshToken Lambda Handler
// Gets new access/id tokens using a refresh token (no re-login needed)

import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { buildResponse } from "../utils.mjs";

const cognitoClient = new CognitoIdentityProviderClient({});
const CLIENT_ID = process.env.USER_POOL_CLIENT_ID;

export const lambdaHandler = async (event) => {
  try {
    const body = JSON.parse(event.body);

    if (!body.refreshToken) {
      return buildResponse(400, { message: "Refresh token is required" });
    }

    // Use REFRESH_TOKEN_AUTH flow to get new tokens
    const command = new InitiateAuthCommand({
      AuthFlow: "REFRESH_TOKEN_AUTH",
      ClientId: CLIENT_ID,
      AuthParameters: {
        REFRESH_TOKEN: body.refreshToken,
      },
    });

    const result = await cognitoClient.send(command);

    return buildResponse(200, {
      message: "Tokens refreshed successfully",
      accessToken: result.AuthenticationResult.AccessToken,
      idToken: result.AuthenticationResult.IdToken,
      expiresIn: result.AuthenticationResult.ExpiresIn,
    });
  } catch (error) {
    console.error("RefreshToken Error:", error);

    if (error.name === "NotAuthorizedException") {
      return buildResponse(401, {
        message: "Refresh token is invalid or expired. Please sign in again.",
      });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
