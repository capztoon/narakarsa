import "dotenv/config";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requiredEnv } from "../config";

const bucket = process.env.AWS_S3_BUCKET || "assets";
let client: S3Client | undefined;

function getClient(): S3Client {
  if (client) return client;

  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (Boolean(accessKeyId) !== Boolean(secretAccessKey)) {
    throw new Error("AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY must be configured together");
  }

  client = new S3Client({
    region: requiredEnv("AWS_REGION"),
    forcePathStyle: true,
    ...(process.env.AWS_ENDPOINT_URL_S3
      ? { endpoint: process.env.AWS_ENDPOINT_URL_S3 }
      : {}),
    ...(accessKeyId && secretAccessKey
      ? { credentials: { accessKeyId, secretAccessKey } }
      : {}),
  });

  return client;
}

export async function uploadAsset(
  key: string,
  body: NonNullable<PutObjectCommandInput["Body"]>,
  contentType: string,
): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function deleteAsset(key: string): Promise<void> {
  await getClient().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}

export async function createAssetReadUrl(
  key: string,
  expiresIn = 900,
): Promise<string> {
  if (!Number.isInteger(expiresIn) || expiresIn < 1 || expiresIn > 3600) {
    throw new RangeError("Asset URL expiration must be between 1 and 3600 seconds");
  }

  const publicBaseUrl = process.env.AWS_PUBLIC_BASE_URL?.trim();
  if (publicBaseUrl) {
    let parsedPublicBaseUrl: URL;
    try {
      parsedPublicBaseUrl = new URL(publicBaseUrl);
    } catch {
      throw new Error("AWS_PUBLIC_BASE_URL must be a valid URL");
    }
    if (
      (parsedPublicBaseUrl.protocol !== "https:" &&
        parsedPublicBaseUrl.hostname !== "localhost") ||
      parsedPublicBaseUrl.username ||
      parsedPublicBaseUrl.password ||
      parsedPublicBaseUrl.search ||
      parsedPublicBaseUrl.hash
    ) {
      throw new Error("AWS_PUBLIC_BASE_URL must be a public HTTPS URL without credentials or query");
    }

    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    return `${parsedPublicBaseUrl.toString().replace(/\/+$/, "")}/${encodedKey}`;
  }

  return getSignedUrl(
    getClient(),
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn },
  );
}
