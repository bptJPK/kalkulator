// Netlify Serverless Function untuk mengambil dataset master secara selamat
// melalui pemboleh ubah persekitaran GAS_API_URL di Netlify.

exports.handler = async function(event, context) {
  const rawOrigin = (event.headers && (event.headers.origin || event.headers.referer)) || "";

  let cleanOrigin = "";
  try {
    if (rawOrigin.startsWith("http")) {
      cleanOrigin = new URL(rawOrigin).origin;
    }
  } catch (err) {
    // Abaikan ralat penghuraian URL dan biarkan cleanOrigin kosong untuk disekat
    cleanOrigin = "";
  }

  // Senarai domain yang dibenarkan mengakses endpoint dataset ini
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

  // Balas 204 untuk permintaan pra-semak CORS (OPTIONS) dari pelayar
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers,
      body: ""
    };
  }

  // Tolak permintaan dari origin yang tidak berada dalam senarai dibenarkan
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
    const response = await fetch(GAS_URL, { redirect: "follow" });
    if (!response.ok) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ status: "error", message: "Sistem sedang diselenggara. Sila cuba sebentar lagi." })
      };
    }

    const data = await response.json();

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
