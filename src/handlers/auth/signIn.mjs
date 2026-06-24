// SignIn Lambda Handler
// Authenticates a user and returns JWT tokens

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

    // Validate required fields
    if (!body.email || !body.password) {
      return buildResponse(400, { message: "Email and password are required" });
    }

    // Call Cognito to authenticate the user
    const command = new InitiateAuthCommand({
      AuthFlow: "USER_PASSWORD_AUTH",
      ClientId: CLIENT_ID,
      AuthParameters: {
        USERNAME: body.email,
        PASSWORD: body.password,
      },
    });

    const result = await cognitoClient.send(command);

    // Return the tokens
    return buildResponse(200, {
      message: "Sign in successful",
      accessToken: result.AuthenticationResult.AccessToken,
      idToken: result.AuthenticationResult.IdToken,
      refreshToken: result.AuthenticationResult.RefreshToken,
      expiresIn: result.AuthenticationResult.ExpiresIn,
    });
  } catch (error) {
    console.error("SignIn Error:", error);

    if (error.name === "NotAuthorizedException") {
      return buildResponse(401, { message: "Invalid email or password" });
    }
    if (error.name === "UserNotConfirmedException") {
      return buildResponse(403, { message: "Please verify your email first" });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
