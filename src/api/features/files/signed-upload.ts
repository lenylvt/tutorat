import { AwsClient } from "aws4fetch";

import { optionalEnv } from "../../lib/optional-env";

const BUCKET = "tutorat-files";

/**
 * A presigned PUT straight to R2, so 500 MB files never pass through the Worker.
 * Null when the R2 API keys are not configured (local dev): the browser then uploads through the API.
 */
export async function signedUploadUrl(env: Env, key: string, contentType: string) {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = optionalEnv(env);

  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
    return null;
  }

  const client = new AwsClient({
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
    service: "s3",
    region: "auto",
  });

  const url = new URL(`https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${BUCKET}/${key}`);

  url.searchParams.set("X-Amz-Expires", "3600");

  const signed = await client.sign(
    new Request(url, { method: "PUT", headers: { "Content-Type": contentType } }),
    {
      aws: { signQuery: true },
    },
  );

  return signed.url;
}
