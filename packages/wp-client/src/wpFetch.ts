import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import crypto from "node:crypto";

/**
 * Official public Let's Encrypt Gen-Y intermediate CA certificates (YE2 -> Root YE -> ISRG Root X2).
 * Required because dxmdvietnam.vn serves only its leaf cert without intermediate fullchain.pem,
 * which causes Node.js on Vercel Linux serverless functions to fail with UNABLE_TO_VERIFY_LEAF_SIGNATURE.
 * All connections still enforce strict TLS verification (`rejectUnauthorized: true`) against Node's
 * built-in `tls.rootCertificates` (ISRG Root X2 / X1).
 */
const LETS_ENCRYPT_YE2_PEM = `-----BEGIN CERTIFICATE-----
MIICjDCCAhGgAwIBAgIQTfOxXdbAeExQfNN7WObxFTAKBggqhkjOPQQDAzAuMQsw
CQYDVQQGEwJVUzENMAsGA1UEChMESVNSRzEQMA4GA1UEAxMHUm9vdCBZRTAeFw0y
NTA5MDMwMDAwMDBaFw0yODA5MDIyMzU5NTlaMDMxCzAJBgNVBAYTAlVTMRYwFAYD
VQQKEw1MZXQncyBFbmNyeXB0MQwwCgYDVQQDEwNZRTIwdjAQBgcqhkjOPQIBBgUr
gQQAIgNiAARxmrQzkdbEEL3MqXt3dJQttYc47axkdDTHud5TPqM2z5uSD5cmk0Wr
HlWXvnlvqBLqiB34kluxIbmMyAiq3/YD6e80/vV259K8XQIdjFXloYOa0mIU71f7
HQ09PvYDlw+jge4wgeswDgYDVR0PAQH/BAQDAgGGMBMGA1UdJQQMMAoGCCsGAQUF
BwMBMBIGA1UdEwEB/wQIMAYBAf8CAQAwHQYDVR0OBBYEFLlZ8o7PIvCG0zdI/3YU
GLqC2FWHMB8GA1UdIwQYMBaAFKPIJlqOoUzQNWP8myPIOq5W809WMDIGCCsGAQUF
BwEBBCYwJDAiBggrBgEFBQcwAoYWaHR0cDovL3llLmkubGVuY3Iub3JnLzATBgNV
HSAEDDAKMAgGBmeBDAECATAnBgNVHR8EIDAeMBygGqAYhhZodHRwOi8veWUuYy5s
ZW5jci5vcmcvMAoGCCqGSM49BAMDA2kAMGYCMQDIcnw5dcZLN9ffynXnnkLD/itS
JEycJPb3sRkzeqBowup7vOsAwaqoCnNn/jh9wycCMQCJM6CPlaOC4pQYYbJtVPYb
DKrIb2EKk5NpOpE6/XttQYZV/3gilB9l+Cc/DOVwmyg=
-----END CERTIFICATE-----`;

const LETS_ENCRYPT_ROOT_YE_PEM = `-----BEGIN CERTIFICATE-----
MIICpjCCAiugAwIBAgIRAIchZfw0tuX7qK3Vs3BftTowCgYIKoZIzj0EAwMwTzEL
MAkGA1UEBhMCVVMxKTAnBgNVBAoTIEludGVybmV0IFNlY3VyaXR5IFJlc2VhcmNo
IEdyb3VwMRUwEwYDVQQDEwxJU1JHIFJvb3QgWDIwHhcNMjYwNTEzMDAwMDAwWhcN
MzIwOTAyMjM1OTU5WjAuMQswCQYDVQQGEwJVUzENMAsGA1UEChMESVNSRzEQMA4G
A1UEAxMHUm9vdCBZRTB2MBAGByqGSM49AgEGBSuBBAAiA2IABDwS/6vhrcVqcbBo
+wgdI3fwn9x7DNJJOY/lTOti0vkwuRN87RhEhTH17E7XyFjWsPYhIPt/wzOqxTd2
b+4ZJNy9ID04YywF9U5zasDVyGSNErVNtz8uSGh5izW87j77GaOB6zCB6DAOBgNV
HQ8BAf8EBAMCAQYwEwYDVR0lBAwwCgYIKwYBBQUHAwEwDwYDVR0TAQH/BAUwAwEB
/zAdBgNVHQ4EFgQUo8gmWo6hTNA1Y/ybI8g6rlbzT1YwHwYDVR0jBBgwFoAUfEKW
rt5LSDv6kviejM9ti6lyN5UwMgYIKwYBBQUHAQEEJjAkMCIGCCsGAQUFBzAChhZo
dHRwOi8veDIuaS5sZW5jci5vcmcvMBMGA1UdIAQMMAowCAYGZ4EMAQIBMCcGA1Ud
HwQgMB4wHKAaoBiGFmh0dHA6Ly94Mi5jLmxlbmNyLm9yZy8wCgYIKoZIzj0EAwMD
aQAwZgIxAMU19WCtmxVND8UHBZRoma49Z7jPs64Dma0eTu1OChVbB/2J7GV3nvYK
Ax54uk1G9QIxAO0miLVJu8PLNiXXXkiE/gsK3CTRTF/aeo4bMX42Zw40csRU6AC2
6hSW1/IWaas6dg==
-----END CERTIFICATE-----`;

const extraIntermediates = new Set<string>([
  LETS_ENCRYPT_YE2_PEM,
  LETS_ENCRYPT_ROOT_YE_PEM,
]);

let cachedAgent: https.Agent | null = null;

function getWpAgent(): https.Agent {
  if (!cachedAgent) {
    cachedAgent = new https.Agent({
      ca: [...tls.rootCertificates, ...Array.from(extraIntermediates)],
      rejectUnauthorized: true,
      keepAlive: false,
      maxSockets: 6,
    });
  }
  return cachedAgent;
}

function downloadPublicIntermediatePem(aiaUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const parsed = new URL(aiaUrl);
      // Only follow official Let's Encrypt AIA issuer URLs
      if (parsed.protocol !== "http:" || !parsed.hostname.endsWith(".i.lencr.org")) {
        return resolve(null);
      }
      const req = http.get(aiaUrl, { timeout: 4000 }, (res) => {
        if (res.statusCode !== 200) return resolve(null);
        const chunks: Buffer[] = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const asText = buf.toString("utf8");
          if (asText.includes("BEGIN CERTIFICATE")) return resolve(asText);
          const b64 = buf.toString("base64").match(/.{1,64}/g)?.join("\n");
          if (!b64) return resolve(null);
          resolve(`-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----`);
        });
      });
      req.on("error", () => resolve(null));
      req.on("timeout", () => {
        req.destroy();
        resolve(null);
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * RFC 5280 AIA chasing fallback if Let's Encrypt rotates dxmdvietnam.vn's intermediate CA.
 * Only downloads public `*.i.lencr.org` intermediates and still validates strictly against
 * Node's built-in trusted roots (`rejectUnauthorized: true`).
 */
async function refreshLetsEncryptChainForHost(hostname: string): Promise<boolean> {
  const leafAiaUrl = await new Promise<string | null>((resolve) => {
    const socket = tls.connect(
      443,
      hostname,
      { servername: hostname, rejectUnauthorized: false, timeout: 4000 },
      () => {
        const cert = socket.getPeerCertificate(false);
        const uri = cert?.infoAccess?.["CA Issuers - URI"]?.[0] || null;
        socket.end();
        resolve(uri);
      }
    );
    socket.on("error", () => resolve(null));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(null);
    });
  });

  if (!leafAiaUrl) return false;

  let currentUrl: string | null = leafAiaUrl;
  let addedAny = false;
  for (let depth = 0; depth < 3 && currentUrl; depth++) {
    const pem = await downloadPublicIntermediatePem(currentUrl);
    if (!pem) break;
    if (!extraIntermediates.has(pem)) {
      extraIntermediates.add(pem);
      addedAny = true;
    }
    try {
      const x509 = new crypto.X509Certificate(pem);
      const nextUri = x509.infoAccess?.match(/CA Issuers - URI:(\S+)/)?.[1] || null;
      currentUrl = nextUri && nextUri !== currentUrl ? nextUri : null;
    } catch {
      break;
    }
  }

  if (addedAny) {
    cachedAgent?.destroy();
    cachedAgent = null;
  }
  return addedAny;
}

function requestJsonOnce<T>(url: string, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        agent: getWpAgent(),
        timeout: timeoutMs,
        headers: {
          Accept: "application/json",
          "User-Agent": "DXMD-RealMap/1.0",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          if (status < 200 || status >= 300) {
            return reject(new Error(`WordPress API returned HTTP ${status} for ${url}`));
          }
          try {
            resolve(JSON.parse(text) as T);
          } catch (err) {
            reject(new Error(`Invalid JSON from WordPress API: ${(err as Error).message}`));
          }
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`WordPress API timeout after ${timeoutMs}ms`));
    });
    req.on("error", reject);
  });
}

function requestRawOnce(
  url: string,
  timeoutMs: number
): Promise<{ buffer: Buffer; contentType: string }> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        agent: getWpAgent(),
        timeout: timeoutMs,
        headers: {
          "User-Agent": "DXMD-RealMap/1.0",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const buffer = Buffer.concat(chunks);
          if (status < 200 || status >= 300) {
            return reject(new Error(`Upstream returned HTTP ${status} for ${url}`));
          }
          resolve({
            buffer,
            contentType: res.headers["content-type"] || "application/octet-stream",
          });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Upstream timeout after ${timeoutMs}ms`));
    });
    req.on("error", reject);
  });
}

export async function wpFetchBuffer(
  url: string,
  timeoutMs = 10_000
): Promise<{ buffer: Buffer; contentType: string }> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await requestRawOnce(url, timeoutMs);
    } catch (err: any) {
      lastError = err;
      const code = err?.code || err?.cause?.code;
      if (
        code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
        code === "UNABLE_TO_GET_ISSUER_CERT" ||
        code === "UNABLE_TO_GET_ISSUER_CERT_LOCALLY"
      ) {
        const hostname = new URL(url).hostname;
        const refreshed = await refreshLetsEncryptChainForHost(hostname);
        if (refreshed) {
          return await requestRawOnce(url, timeoutMs);
        }
        throw err;
      }
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  throw lastError;
}

export async function wpRequest(
  url: string,
  options: {
    method?: "GET" | "POST" | "DELETE";
    headers?: Record<string, string>;
    body?: Buffer;
    timeoutMs?: number;
  } = {}
): Promise<{
  status: number;
  ok: boolean;
  headers: http.IncomingHttpHeaders;
  text: string;
  json: <T = any>() => T;
}> {
  const { method = "GET", headers = {}, body, timeoutMs = 15_000 } = options;

  const execOnce = () =>
    new Promise<{
      status: number;
      ok: boolean;
      headers: http.IncomingHttpHeaders;
      text: string;
      json: <T = any>() => T;
    }>(
      (resolve, reject) => {
        const req = https.request(
          url,
          {
            method,
            agent: getWpAgent(),
            timeout: timeoutMs,
            headers: {
              "User-Agent": "DXMD-RealMap/1.0",
              ...(body ? { "Content-Length": String(body.byteLength) } : {}),
              ...headers,
            },
          },
          (res) => {
            const status = res.statusCode || 0;
            const chunks: Buffer[] = [];
            res.on("data", (c) => chunks.push(c));
            res.on("end", () => {
              const text = Buffer.concat(chunks).toString("utf8");
              resolve({
                status,
                ok: status >= 200 && status < 300,
                headers: res.headers,
                text,
                json: <T = any>() => JSON.parse(text) as T,
              });
            });
          }
        );

        req.on("timeout", () => {
          req.destroy(new Error(`WordPress request timeout after ${timeoutMs}ms`));
        });
        req.on("error", reject);
        if (body) req.write(body);
        req.end();
      }
    );

  try {
    return await execOnce();
  } catch (err: any) {
    const code = err?.code || err?.cause?.code;
    if (
      code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
      code === "UNABLE_TO_GET_ISSUER_CERT" ||
      code === "UNABLE_TO_GET_ISSUER_CERT_LOCALLY"
    ) {
      const hostname = new URL(url).hostname;
      const refreshed = await refreshLetsEncryptChainForHost(hostname);
      if (refreshed) {
        return await execOnce();
      }
    }
    throw err;
  }
}

export async function wpFetchJson<T>(url: string, timeoutMs = 8_000): Promise<T> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await requestJsonOnce<T>(url, timeoutMs);
    } catch (err: any) {
      lastError = err;
      const code = err?.code || err?.cause?.code;

      if (
        code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
        code === "UNABLE_TO_GET_ISSUER_CERT" ||
        code === "UNABLE_TO_GET_ISSUER_CERT_LOCALLY"
      ) {
        const hostname = new URL(url).hostname;
        const refreshed = await refreshLetsEncryptChainForHost(hostname);
        if (refreshed) {
          return await requestJsonOnce<T>(url, timeoutMs);
        }
        throw err;
      }

      const isTransient =
        code === "ECONNRESET" ||
        code === "ETIMEDOUT" ||
        code === "EPIPE" ||
        code === "EAI_AGAIN" ||
        String(err?.message || "").includes("timeout");

      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }

      await new Promise((r) => setTimeout(r, attempt * 350));
    }
  }

  throw lastError;
}
