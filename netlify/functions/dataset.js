// Netlify Serverless Function untuk mengambil dataset secara selamat
// melalui pemboleh ubah persekitaran GAS_API_URL di Netlify.

exports.handler = async function(event, context) {
  const rawOrigin = (event.headers && (event.headers.origin || event.headers.referer)) || "";

  let cleanOrigin = "";
  try {
    if (rawOrigin.startsWith("http")) {
      cleanOrigin = new URL(rawOrigin).origin;
    }
  } catch (err) {
    cleanOrigin = "";
  }

  const allowedOrigins = [
    "https://tauliahjpk.fyi",
    "https://www.tauliahjpk.fyi",
    "https://kalkulator-tauliahjpk.netlify.app"
  ];

  const corsOrigin = allowedOrigins.includes(cleanOrigin) ? cleanOrigin : "https://tauliahjpk.fyi";

  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": corsOrigin,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS"
  };

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers,
      body: ""
    };
  }

  if (!allowedOrigins.includes(cleanOrigin)) {
    return {
      statusCode: 403,
      headers,
      body: JSON.stringify({ status: "error", message: "Akses tidak dibenarkan." })
    };
  }

  const GAS_URL = process.env.GAS_API_URL;
  if (!GAS_URL) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ status: "error", message: "Sistem sedang diselenggara. Sila cuba sebentar lagi." })
    };
  }

  try {
    const targetUrl = new URL(GAS_URL);
    const qs = event.queryStringParameters || {};
    ["type", "pCode", "cCode", "scope"].forEach((key) => {
      if (qs[key] !== undefined && String(qs[key]).trim() !== "") {
        targetUrl.searchParams.set(key, String(qs[key]).trim());
      }
    });

    const response = await fetch(targetUrl.toString(), { redirect: "follow" });
    if (!response.ok) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ status: "error", message: "Sistem sedang diselenggara. Sila cuba sebentar lagi." })
      };
    }

    const rawText = await response.text();
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ status: "error", message: "Respons dataset bukan JSON yang sah." })
      };
    }

    return {
      statusCode: 200,
      headers: {
        ...headers,
        "Cache-Control": "public, max-age=3600, s-maxage=3600"
      },
      body: JSON.stringify(data)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ status: "error", message: "Sistem sedang diselenggara. Sila cuba sebentar lagi." })
    };
  }
};
