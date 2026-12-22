// OpenAPI 3.1 contract and request validation (ROADMAP G12.4).
//
// server/api/operations.mjs lists every operation the server handles and server/api/schemas.mjs
// the request bodies it validates. openApiDocument() builds the published contract (served at
// GET /api/openapi.json and written to docs/reference/openapi.json by `npm run docs:openapi`), and
// validateRequestBody() rejects a body that breaks its schema before any handler runs.
// tests/openapi.test.mjs keeps the operation list, docs/reference/API.md and the route handlers
// in step.
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { OPERATIONS } from "./api/operations.mjs";
import { REQUEST_SCHEMAS } from "./api/schemas.mjs";
import { DomainError } from "./domain/journeys.mjs";

const IDEMPOTENT = new Set(["POST /api/messaging/link-challenges", "PATCH /api/messaging/binding", "DELETE /api/messaging/binding", "POST /api/journeys", "POST /api/commerce/orders"]);
const TAGS = {
  Messaging:"Phone binding, SMS webhooks and limited tracking",
  Public: "No session needed",
  Accounts: "Accounts, sessions and privacy",
  Journeys: "Trip planning and saved journeys",
  Records: "Saved records, alerts and Guardian",
  Assistant: "Assistant and conversations",
  Shopping: "Flights and supplier shopping",
  Booking: "Protected booking and servicing",
  Transit: "Transit data and calculators",
  Operator: "Operator tools",
  Commerce: "Sandbox commerce",
};

const operationKey = (op) => `${op.method} ${op.path}`;
const operationId = (op) =>
  op.method.toLowerCase() +
  op.path
    .replace(/^\/api/, "")
    .split(/[/.-]/)
    .filter(Boolean)
    .map((part) => (part.startsWith(":") ? "By" + part[1].toUpperCase() + part.slice(2) : part[0].toUpperCase() + part.slice(1)))
    .join("");

const errorResponse = { description: "Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } };
const messagingBinding = {type:'object',required:['enabled','number','binding','deliveries'],properties:{enabled:{type:'boolean'},number:{type:['string','null']},binding:{type:['object','null'],properties:{id:{type:'string'},version:{type:'integer'},phone:{type:'string',description:'Masked phone number'},consent:{type:'boolean'},verifiedUntil:{type:'integer'},conversationId:{type:['string','null']},alerts:{type:'boolean'},details:{type:'boolean'},journeyIds:{type:['array','null'],items:{type:'string'}},majorOnly:{type:'boolean'}}},deliveries:{type:'array',items:{type:'object',properties:{id:{type:'string'},status:{type:'string'},createdAt:{type:'integer'},expiresAt:{type:'integer'}}}}}};
const RESPONSE_SCHEMAS = {
  'POST /api/messaging/link-challenges':{type:'object',required:['id','token','expiresAt','number'],properties:{id:{type:'string'},token:{type:['string','null'],description:'Single-use proof token; null on idempotent replay'},expiresAt:{type:'integer'},number:{type:'string'}}},
  'GET /api/messaging/binding':messagingBinding,
  'PATCH /api/messaging/binding':messagingBinding,
  'DELETE /api/messaging/binding':messagingBinding,
  'GET /api/messaging/tracking/:token':{type:'object',required:['from','to','state','arrival','expiresAt','legs'],properties:{from:{type:'string'},to:{type:'string'},state:{type:'string'},arrival:{type:'string'},dataMode:{type:'string'},expiresAt:{type:'integer'},legs:{type:'array',items:{type:'object',properties:{operator:{type:'string'},service:{type:'string'},departure:{type:'string'},arrival:{type:'string'},tracking:{type:'object',properties:{source:{type:'string'},label:{type:'string'},observedAt:{type:['string','null']},ageSeconds:{type:['number','null']},position:{type:['array','null'],items:{type:'number'},minItems:2,maxItems:2}}}}}}}},
  "GET /api/health/live": { type: "object", required: ["status"], properties: { status: { const: "live" }, uptimeSeconds: { type: "integer" }, requestId: { type: "string" } } },
  "GET /api/health/ready": {
    type: "object",
    required: ["status", "checks"],
    properties: { status: { enum: ["ready", "not ready"] }, checks: { type: "object", additionalProperties: { type: "object", required: ["ok"], properties: { ok: { type: "boolean" } } } }, requestId: { type: "string" } },
  },
};

let cachedDocument;
export function openApiDocument() {
  if (cachedDocument) return cachedDocument;
  const paths = {};
  for (const op of OPERATIONS) {
    const key = operationKey(op);
    const parameters = [
      ...[...op.path.matchAll(/:(\w+)/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } })),
      ...(op.query ?? []).map((name) => ({ name, in: "query", required: false, schema: { type: "string" } })),
      ...(IDEMPOTENT.has(key) ? [{ name: "Idempotency-Key", in: "header", required: true, schema: { type: "string", maxLength: 200 } }] : []),
    ];
    const mutating = op.method !== "GET";
    const messagingWebhook=op.auth==='signature'&&op.path.includes('/messaging/');
    const security =
      messagingWebhook ? [{twilioSignature:[]}] : op.auth === "session" ? [mutating ? { sessionCookie: [], csrfToken: [] } : { sessionCookie: [] }] : op.auth === "optional-session" ? [{}, { sessionCookie: [] }] : [];
    const body = REQUEST_SCHEMAS[key];
    const success = RESPONSE_SCHEMAS[key];
    const operation = {
      operationId: operationId(op),
      tags: [op.tag],
      summary: op.summary,
      security,
      ...(parameters.length ? { parameters } : {}),
      ...(op.auth === "signature" ? { description: "Signed webhook callback; see docs/reference/API.md for the signature header." } : {}),
      ...(body || messagingWebhook || (mutating && op.auth !== "signature")
        ? { requestBody: { required: messagingWebhook||Boolean(body?.required), content: { [messagingWebhook?"application/x-www-form-urlencoded":"application/json"]: { schema: body ?? { type: "object",additionalProperties:{type:"string"} } } } } }
        : {}),
      responses: {
        "2XX": { description: "Success", content: { [messagingWebhook?"text/xml":"application/json"]: { schema: messagingWebhook?{type:"string",example:"<Response/>"}:success ?? {} } } },
        ...(key === "GET /api/health/ready" ? { 503: { description: "Not ready", content: { "application/json": { schema: success } } } } : {}),
        "4XX": errorResponse,
        "5XX": errorResponse,
      },
    };
    const path = op.path.replace(/:(\w+)/g, "{$1}");
    (paths[path] ??= {})[op.method.toLowerCase()] = operation;
  }
  cachedDocument = {
    openapi: "3.1.0",
    info: {
      title: "Wayline API",
      version: "2.0.0",
      description:
        "Generated from server/api/operations.mjs and server/api/schemas.mjs. Conventions for sessions, CSRF, versions, idempotency, rate limits and errors are in docs/reference/API.md. Request bodies listed with a schema are validated before the handler runs; other bodies are validated by their handlers.",
    },
    servers: [{ url: "/" }],
    tags: Object.entries(TAGS).map(([name, description]) => ({ name, description })),
    paths,
    components: {
      securitySchemes: {
        twilioSignature:{type:'apiKey',in:'header',name:'X-Twilio-Signature',description:'Twilio SDK validation over configured public URL and every received form parameter; account and phone are checked.'},
        sessionCookie: { type: "apiKey", in: "cookie", name: "wayline_session", description: "Created by GET /api/bootstrap." },
        csrfToken: { type: "apiKey", in: "header", name: "x-csrf-token", description: "The csrf value from GET /api/bootstrap; required on every change." },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error", "code", "requestId"],
          properties: {
            error: { type: "string" },
            code: { type: "string" },
            requestId: { type: "string" },
            details: { type: "array", items: { type: "object", properties: { path: { type: "string" }, message: { type: "string" } } } },
          },
        },
      },
    },
  };
  return cachedDocument;
}

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validators = OPERATIONS.filter((op) => REQUEST_SCHEMAS[operationKey(op)]).map((op) => ({
  method: op.method,
  pattern: new RegExp("^" + op.path.replace(/[.]/g, "\\.").replace(/:(\w+)/g, "[^/]+") + "$"),
  validate: ajv.compile(REQUEST_SCHEMAS[operationKey(op)]),
}));

export function validateRequestBody(method, pathname, body) {
  const match = validators.find((v) => v.method === method && v.pattern.test(pathname));
  if (!match || match.validate(body)) return;
  const details = match.validate.errors.slice(0, 10).map((error) => ({
    path: error.instancePath || (error.params?.missingProperty ? "/" + error.params.missingProperty : "/"),
    message: error.message,
  }));
  const error = new DomainError(`Request does not match the API contract: ${details[0].path} ${details[0].message}.`, 400, "INVALID_INPUT");
  error.details = details;
  throw error;
}
