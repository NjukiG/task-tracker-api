// CreateTask Lambda Handler
// Receives a POST request, validates input, creates a task record in DynamoDB

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import { buildResponse } from "./utils.mjs";

// Initialize DynamoDB client outside the handler for connection reuse across invocations
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Table name injected via environment variable from template.yaml
const TABLE_NAME = process.env.TASKS_TABLE;

export const lambdaHandler = async (event) => {
  try {
    // Parse the incoming JSON request body
    const body = JSON.parse(event.body);

    // Validate that title is provided (required field)
    if (!body.title) {
      return buildResponse(400, { message: "Title is required" });
    }

    // Build the task object with generated fields
    const task = {
      id: randomUUID(),
      title: body.title,
      description: body.description || "",
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    // Store the task in DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: task,
      }),
    );

    // Return 201 Created with the full task object
    return buildResponse(201, task);
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
