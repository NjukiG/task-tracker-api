// GetTask Lambda Handler
// Retrieves a single task by ID from DynamoDB

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { buildResponse } from "./utils.mjs";

// Initialize DynamoDB client outside the handler for connection reuse
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Table name injected via environment variable from template.yaml
const TABLE_NAME = process.env.TASKS_TABLE;

export const lambdaHandler = async (event) => {
  try {
    // Extract the task ID from the URL path (/tasks/{id})
    const id = event.pathParameters.id;

    // Fetch the specific task by its primary key
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { id: id },
      }),
    );

    // If no item found, return 404
    if (!result.Item) {
      return buildResponse(404, { message: "Task not found" });
    }

    // Return the task
    return buildResponse(200, result.Item);
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
