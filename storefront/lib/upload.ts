import crypto from 'node:crypto';

// Personaliser photo store. The returned URL is attached to the cart line and
// MUST survive into the Shopify order — CJ reads it to make the ornament, so it
// has to be a real, openable, persistent URL.
//
// Backends, in priority order (first one whose env is configured wins):
//   1. Shopify Files   (SHOPIFY_ADMIN_API_TOKEN)      — preferred; lives with the order data
//   2. S3              (S3_BUCKET + AWS_* creds)       — fallback
//   3. Cloudinary      (CLOUDINARY_* creds)            — fallback
//   4. Vercel Blob     (BLOB_READ_WRITE_TOKEN)         — fallback
//   5. Stub            (ALLOW_STUB_UPLOAD=1)           — LOCAL DEV ONLY
//
// If nothing is configured we THROW rather than return a fake URL — a silent
// stub in production loses the customer's photo and breaks fulfilment.

export type PhotoBackend = 'shopify-files' | 's3' | 'cloudinary' | 'vercel-blob' | 'stub';
export type StoredPhoto = { url: string; backend: PhotoBackend };

function safeName(file: File): string {
  const base = (file.name || 'photo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  const stamp = new Date().getTime();
  const rand = crypto.randomBytes(4).toString('hex');
  return `ornament/${stamp}-${rand}-${base}`;
}

export async function storePhoto(file: File): Promise<StoredPhoto> {
  const name = safeName(file);

  // 1) Shopify Files (preferred)
  if (process.env.SHOPIFY_ADMIN_API_TOKEN && process.env.SHOPIFY_STORE_DOMAIN) {
    return { url: await uploadToShopifyFiles(file, name), backend: 'shopify-files' };
  }

  // 2) S3
  if (process.env.S3_BUCKET && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    return { url: await uploadToS3(file, name), backend: 's3' };
  }

  // 3) Cloudinary
  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    return { url: await uploadToCloudinary(file), backend: 'cloudinary' };
  }

  // 4) Vercel Blob
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(name, file, { access: 'public', addRandomSuffix: true });
    return { url: blob.url, backend: 'vercel-blob' };
  }

  // 5) Dev-only stub — never silently in production.
  if (process.env.ALLOW_STUB_UPLOAD === '1') {
    return {
      url: `https://stub.scruffyboy.invalid/uploads/${encodeURIComponent(name)}`,
      backend: 'stub',
    };
  }

  throw new Error(
    'No photo storage backend configured. Set SHOPIFY_ADMIN_API_TOKEN (preferred), ' +
      'or S3_BUCKET+AWS_* , or CLOUDINARY_* , or BLOB_READ_WRITE_TOKEN. ' +
      '(ALLOW_STUB_UPLOAD=1 enables a fake URL for local testing only.)',
  );
}

// ── Shopify Files backend ─────────────────────────────────────
async function adminGraphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_ADMIN_API_TOKEN as string;
  const version =
    process.env.SHOPIFY_ADMIN_API_VERSION ||
    process.env.SHOPIFY_STOREFRONT_API_VERSION ||
    '2024-10';
  const res = await fetch(`https://${domain}/admin/api/${version}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
    body: JSON.stringify({ query, variables }),
  });
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (json.errors) throw new Error(`Admin API error: ${JSON.stringify(json.errors)}`);
  return json.data as T;
}

async function uploadToShopifyFiles(file: File, filename: string): Promise<string> {
  // 1) request a staged upload target (resource IMAGE → yields a MediaImage)
  const staged = await adminGraphql<{
    stagedUploadsCreate: {
      stagedTargets: { url: string; resourceUrl: string; parameters: { name: string; value: string }[] }[];
      userErrors: { field: string[]; message: string }[];
    };
  }>(
    `mutation stage($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) {
        stagedTargets { url resourceUrl parameters { name value } }
        userErrors { field message }
      }
    }`,
    {
      input: [
        {
          filename,
          mimeType: file.type,
          httpMethod: 'POST',
          resource: 'IMAGE',
          fileSize: String(file.size),
        },
      ],
    },
  );
  const errs = staged.stagedUploadsCreate.userErrors;
  if (errs?.length) throw new Error(`stagedUploadsCreate: ${errs[0].message}`);
  const target = staged.stagedUploadsCreate.stagedTargets[0];

  // 2) upload the bytes to the target
  const fd = new FormData();
  for (const p of target.parameters) fd.append(p.name, p.value);
  fd.append('file', file);
  const up = await fetch(target.url, { method: 'POST', body: fd });
  if (!up.ok) throw new Error(`staged upload failed: HTTP ${up.status}`);

  // 3) register the file in Shopify
  const created = await adminGraphql<{
    fileCreate: {
      files: { id: string; fileStatus: string; image: { url: string } | null }[];
      userErrors: { field: string[]; message: string }[];
    };
  }>(
    `mutation create($files: [FileCreateInput!]!) {
      fileCreate(files: $files) {
        files { id fileStatus ... on MediaImage { image { url } } }
        userErrors { field message }
      }
    }`,
    { files: [{ alt: filename, contentType: 'IMAGE', originalSource: target.resourceUrl }] },
  );
  const cErrs = created.fileCreate.userErrors;
  if (cErrs?.length) throw new Error(`fileCreate: ${cErrs[0].message}`);
  const created0 = created.fileCreate.files[0];
  let url = created0?.image?.url ?? null;
  const id = created0?.id;

  // 4) poll until Shopify has processed the image and exposes a stable CDN URL
  for (let i = 0; i < 8 && !url && id; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const polled = await adminGraphql<{ node: { image: { url: string } | null } | null }>(
      `query node($id: ID!) { node(id: $id) { ... on MediaImage { image { url } } } }`,
      { id },
    );
    url = polled.node?.image?.url ?? null;
  }
  if (!url) throw new Error('Shopify file created but no CDN URL is ready yet.');
  return url;
}

// ── S3 backend ────────────────────────────────────────────────
// Uses @aws-sdk/client-s3, loaded via an ignored dynamic import so the package
// is only required when S3 is actually configured (no hard dependency / bundle).
async function uploadToS3(file: File, key: string): Promise<string> {
  const region = process.env.AWS_REGION || 'us-east-1';
  const bucket = process.env.S3_BUCKET as string;

  // Variable specifier + webpackIgnore so the (optional) package is neither
  // type-resolved at compile time nor bundled — it's required at runtime only.
  const pkg = '@aws-sdk/client-s3';
  let sdk: {
    S3Client: new (cfg: unknown) => { send: (cmd: unknown) => Promise<unknown> };
    PutObjectCommand: new (input: unknown) => unknown;
  };
  try {
    sdk = await import(/* webpackIgnore: true */ pkg);
  } catch {
    throw new Error('S3 is configured but @aws-sdk/client-s3 is not installed. Run: npm i @aws-sdk/client-s3');
  }

  const client = new sdk.S3Client({
    region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    },
  });
  const body = Buffer.from(await file.arrayBuffer());
  await client.send(
    new sdk.PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: file.type,
    }),
  );

  const base =
    process.env.S3_PUBLIC_BASE_URL?.replace(/\/$/, '') ||
    `https://${bucket}.s3.${region}.amazonaws.com`;
  return `${base}/${key}`;
}

// ── Cloudinary backend ────────────────────────────────────────
// Signed REST upload — no SDK needed.
async function uploadToCloudinary(file: File): Promise<string> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME as string;
  const apiKey = process.env.CLOUDINARY_API_KEY as string;
  const apiSecret = process.env.CLOUDINARY_API_SECRET as string;
  const folder = process.env.CLOUDINARY_FOLDER || 'ornament';
  const timestamp = Math.floor(new Date().getTime() / 1000);

  // Sign all params except file/api_key/signature, sorted alphabetically.
  const toSign = `folder=${folder}&timestamp=${timestamp}`;
  const signature = crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const json = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !json.secure_url) {
    throw new Error(`Cloudinary upload failed: ${json.error?.message || `HTTP ${res.status}`}`);
  }
  return json.secure_url;
}
