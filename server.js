const http = require("http");
const fs = require("fs");
const path = require("path");
const ManagerAgent = require("./agents/managerAgent");

const DEFAULT_PORT = Number(process.env.PORT || 3000);
const managerAgent = new ManagerAgent();
const dataDirectory = path.join(__dirname, "data");
const publicDirectory = path.join(__dirname, "public");

let controls = {
  forceRush: false,
};

function readJson(fileName) {
  const filePath = path.join(dataDirectory, fileName);
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function buildState() {
  const cars = readJson("cars.json");
  const employees = readJson("employees.json");
  return managerAgent.run({ cars, employees, controls });
}

function writeJsonResponse(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  });
  response.end(JSON.stringify(payload, null, 2));
}

function serveStaticFile(requestPath, response) {
  const cleanPath = requestPath.split("?")[0];
  const normalizedPath = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
  const filePath = path.join(publicDirectory, normalizedPath);

  if (!filePath.startsWith(publicDirectory) || !fs.existsSync(filePath)) {
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("Not found");
    return;
  }

  const extension = path.extname(filePath);
  const contentTypeMap = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
  };

  response.writeHead(200, {
    "Content-Type": contentTypeMap[extension] ?? "text/plain; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
  });
  response.end(fs.readFileSync(filePath));
}

function parseRequestBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

async function handleRequest(request, response) {
  try {
    const requestPath = request.url.split("?")[0];

    if (request.method === "GET" && requestPath === "/api/state") {
      writeJsonResponse(response, 200, buildState());
      return;
    }

    if (request.method === "POST" && requestPath === "/api/controls") {
      const nextControls = await parseRequestBody(request);
      controls = {
        ...controls,
        forceRush: Boolean(nextControls.forceRush),
      };
      writeJsonResponse(response, 200, buildState());
      return;
    }

    if (request.method === "GET") {
      serveStaticFile(request.url, response);
      return;
    }

    writeJsonResponse(response, 405, { error: "Method not allowed" });
  } catch (error) {
    writeJsonResponse(response, 500, {
      error: "Internal server error",
      details: error.message,
    });
  }
}

function startServer(port) {
  const server = http.createServer(handleRequest);

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      const nextPort = port + 1;
      console.log(`Port ${port} in use. Retrying on http://localhost:${nextPort}`);
      setTimeout(() => startServer(nextPort), 150);
      return;
    }

    throw error;
  });

  server.listen(port, () => {
    console.log(`AI Car Wash Operations Manager running at http://localhost:${port}`);
  });
} 

startServer(DEFAULT_PORT);
