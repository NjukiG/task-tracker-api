// SignUp Lambda Handler
// Registers a new user with Cognito (email + password)

import {
  CognitoIdentityProviderClient,
  SignUpCommand,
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

    // Call Cognito to register the user
    const command = new SignUpCommand({
      ClientId: CLIENT_ID,
      Username: body.email,
      Password: body.password,
      UserAttributes: [
        { Name: "email", Value: body.email },
        ...(body.name ? [{ Name: "name", Value: body.name }] : []),
      ],
    });

    const result = await cognitoClient.send(command);

    return buildResponse(201, {
      message:
        "User registered successfully. Check your email for a verification code.",
      userSub: result.UserSub,
      confirmed: result.UserConfirmed,
    });
  } catch (error) {
    console.error("SignUp Error:", error);

    // Return user-friendly error messages for common cases
    if (error.name === "UsernameExistsException") {
      return buildResponse(409, {
        message: "A user with this email already exists",
      });
    }
    if (error.name === "InvalidPasswordException") {
      return buildResponse(400, { message: error.message });
    }

    return buildResponse(500, { message: "Internal server error" });
  }
};
