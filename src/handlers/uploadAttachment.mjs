// UploadAttachment Lambda Handler
// Uploads a file to S3 and stores attachment metadata on the task

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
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

    // 1. Check if task exists
    const existing = await docClient.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { id: id } }),
    );

    if (!existing.Item) {
      return buildResponse(404, { message: "Task not found" });
    }

    // 2. Get file data from the request
    // API Gateway may or may not base64-encode the body depending on content type
    const fileContent = event.isBase64Encoded
      ? Buffer.from(event.body, "base64")
      : Buffer.from(event.body);
    const filename =
      event.headers["x-filename"] ||
      event.headers["X-Filename"] ||
      "attachment";
    const contentType =
      event.headers["content-type"] ||
      event.headers["Content-Type"] ||
      "application/octet-stream";

    // 3. Build the S3 key (path where file is stored)
    const s3Key = `tasks/${id}/${filename}`;

    // 4. Upload to S3
    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: s3Key,
        Body: fileContent,
        ContentType: contentType,
      }),
    );

    // 5. Update the task record with attachment metadata
    const attachmentMeta = {
      filename: filename,
      s3Key: s3Key,
      uploadedAt: new Date().toISOString(),
    };

    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { id: id },
        UpdateExpression: "SET attachment = :attachment",
        ExpressionAttributeValues: { ":attachment": attachmentMeta },
      }),
    );

    // 6. Return the metadata
    return buildResponse(200, attachmentMeta);
  } catch (error) {
    console.error("Error:", error);
    return buildResponse(500, { message: "Internal server error" });
  }
};
