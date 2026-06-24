// DeleteTask Lambda Handler
// Deletes a task from DynamoDB by its ID
// Also cleans up any associated S3 attachment

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { buildResponse } from "./utils.mjs";

// Initialize clients
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const s3Client = new S3Client({});

// Environment variables from template.yaml
const TABLE_NAME = process.env.TASKS_TABLE;
const BUCKET_NAME = process.env.ATTACHMENTS_BUCKET;

export const lambdaHandler = async (event) => {
  try {
    // Extract the task ID from the URL path
    const id = event.pathParameters.id;

    // Check if the task exists before trying to delete
    const existing = await docClient.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { id: id } }),
    );

    if (!existing.Item) {
      return buildResponse(404, { message: "Task not found" });
    }

    // If the task has an attachment, delete it from S3 first
    if (existing.Item.attachment && existing.Item.attachment.s3Key) {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: BUCKET_NAME,
          Key: existing.Item.attachment.s3Key,
        }),
      );
    }

    // Delete the task from DynamoDB
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { id: id },
      }),
    );

    // Return success confirmation
    return buildResponse(200, { message: "Task deleted successfully", id: id });
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
