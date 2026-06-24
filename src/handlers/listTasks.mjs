// ListTasks Lambda Handler
// Retrieves all tasks from the DynamoDB table

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { buildResponse } from "./utils.mjs";

// Initialize DynamoDB client outside the handler for connection reuse
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Table name injected via environment variable from template.yaml
const TABLE_NAME = process.env.TASKS_TABLE;

export const lambdaHandler = async () => {
  try {
    // Scan returns ALL items in the table (fine for small datasets)
    const result = await docClient.send(
      new ScanCommand({ TableName: TABLE_NAME }),
    );

    // Return 200 OK with the array of tasks
    return buildResponse(200, result.Items);
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
