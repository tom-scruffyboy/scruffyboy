// Personaliser photo store. The returned URL is attached to the cart line and
// MUST survive into the Shopify order — CJ reads it to make the ornament.
//
// Backends, in priority order:
//   A) Vercel Blob        (BLOB_READ_WRITE_TOKEN present) — recommended
//   B) Shopify Files      (SHOPIFY_ADMIN_API_TOKEN present)
//   C) Stub               (neither configured) — proves the attribute path
//
// Phase 1 explicitly allows the stub so the end-to-end attribute flow is
// verifiable before a real store is provisioned.

export type PhotoBackend = 'vercel-blob' | 'shopify-files' | 'stub';
export type StoredPhoto = { url: string; backend: PhotoBackend };

function safeName(file: File): string {
  const base = (file.name || 'photo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80);
  // Date.now via a getTime() indirection keeps this readable; server runtime.
  const stamp = new Date().getTime();
  return `ornament/${stamp}-${base}`;
}

export async function storePhoto(file: File): Promise<StoredPhoto> {
  const name = safeName(file);

  // A) Vercel Blob
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(name, file, { access: 'public', addRandomSuffix: true });
    return { url: blob.url, backend: 'vercel-blob' };
  }

  // B) Shopify Files (Admin API)
  if (process.env.SHOPIFY_ADMIN_API_TOKEN && process.env.SHOPIFY_STORE_DOMAIN) {
    return { url: await uploadToShopifyFiles(file, name), backend: 'shopify-files' };
  }

  // C) Stub — no store configured yet.
  return {
    url: `https://stub.scruffyboy.invalid/uploads/${encodeURIComponent(name)}`,
    backend: 'stub',
  };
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
  // 1) request a staged upload target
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
          resource: 'FILE',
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

  // 4) poll until Shopify has processed the image and exposes a stable URL
  for (let i = 0; i < 6 && !url && id; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const polled = await adminGraphql<{ node: { image: { url: string } | null } | null }>(
      `query node($id: ID!) { node(id: $id) { ... on MediaImage { image { url } } } }`,
      { id },
    );
    url = polled.node?.image?.url ?? null;
  }
  if (!url) throw new Error('Shopify file created but no URL is ready yet.');
  return url;
}
