// UpdateTask Lambda Handler
// Updates specific fields of an existing task in DynamoDB

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { buildResponse } from "./utils.mjs";

// Initialize DynamoDB client outside the handler for connection reuse
const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Table name injected via environment variable from template.yaml
const TABLE_NAME = process.env.TASKS_TABLE;

// Only these status values are allowed
const VALID_STATUSES = ["pending", "in-progress", "completed"];

export const lambdaHandler = async (event) => {
  try {
    // 1. Extract task ID from URL path
    const id = event.pathParameters.id;

    // 2. Parse the request body
    const body = JSON.parse(event.body);

    // 3. Validate status if provided
    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return buildResponse(400, {
        message: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`,
      });
    }

    // 4. Check if task exists
    const existing = await docClient.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { id: id } }),
    );

    if (!existing.Item) {
      return buildResponse(404, { message: "Task not found" });
    }

    // 5. Build dynamic update expression from provided fields only
    const updateFields = [];
    const expressionValues = {};

    if (body.title) {
      updateFields.push("title = :title");
      expressionValues[":title"] = body.title;
    }
    if (body.description !== undefined) {
      updateFields.push("description = :description");
      expressionValues[":description"] = body.description;
    }
    if (body.status) {
      updateFields.push("#s = :status");
      expressionValues[":status"] = body.status;
    }

    // Always add updatedAt timestamp
    updateFields.push("updatedAt = :updatedAt");
    expressionValues[":updatedAt"] = new Date().toISOString();

    // 6. Run the update
    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { id: id },
        UpdateExpression: "SET " + updateFields.join(", "),
        ExpressionAttributeValues: expressionValues,
        // "status" is a reserved word in DynamoDB, so we use a name alias
        ...(body.status && { ExpressionAttributeNames: { "#s": "status" } }),
        ReturnValues: "ALL_NEW",
      }),
    );

    // 7. Return the updated task
    return buildResponse(200, result.Attributes);
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
