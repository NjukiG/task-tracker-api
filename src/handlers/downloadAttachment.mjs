// DownloadAttachment Lambda Handler
// Generates a presigned URL for downloading a task's attachment from S3

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { buildResponse } from "./utils.mjs";

// Initialize clients
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const s3Client = new S3Client({});

const TABLE_NAME = process.env.TASKS_TABLE;
const BUCKET_NAME = process.env.ATTACHMENTS_BUCKET;

export const lambdaHandler = async (event) => {
  try {
    const id = event.pathParameters.id;

    // 1. Get the task to find attachment metadata
    const result = await docClient.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { id: id } }),
    );

    if (!result.Item) {
      return buildResponse(404, { message: "Task not found" });
    }

    // 2. Check if task has an attachment
    if (!result.Item.attachment) {
      return buildResponse(404, {
        message: "No attachment found for this task",
      });
    }

    // 3. Generate a presigned URL (valid for 15 minutes)
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: result.Item.attachment.s3Key,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn: 900 });

    // 4. Return the download URL
    return buildResponse(200, {
      url: url,
      filename: result.Item.attachment.filename,
      expiresIn: 900,
    });
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
