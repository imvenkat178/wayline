// Request body schemas for the API contract (ROADMAP G12.4), keyed by "METHOD path" exactly as
// in server/api/operations.mjs. They check the shape and types of the fields each handler reads;
// the handlers still apply the business rules (lengths, allowed transitions, versions) and their
// specific error codes. Unknown extra fields are allowed so older clients keep working.
const object = (properties, required = []) => ({ type: "object", properties, ...(required.length ? { required } : {}), additionalProperties: true });
const string = (maxLength) => ({ type: "string", ...(maxLength ? { maxLength } : {}) });
const code = { type: ["string", "number"] };
const id = { type: ["string", "null"], maxLength: 200 };

export const REQUEST_SCHEMAS = {
  "POST /api/messaging/link-challenges": {type:"object",properties:{version:{type:"integer",minimum:0}},required:["version"],additionalProperties:false},
  "PATCH /api/messaging/binding": {type:"object",properties:{version:{type:"integer",minimum:1},conversationId:{type:["string","null"],maxLength:100},alerts:{type:"boolean"},details:{type:"boolean"},journeyIds:{type:["array","null"],maxItems:100,uniqueItems:true,items:{type:"string",maxLength:100}},majorOnly:{type:"boolean"}},required:["version"],additionalProperties:false},
  "POST /api/messaging/location/:token": {type:"object",properties:{lat:{type:"number",minimum:-90,maximum:90},lon:{type:"number",minimum:-180,maximum:180},accuracy:{type:"number",minimum:0}},required:["lat","lon","accuracy"],additionalProperties:false},
  "DELETE /api/messaging/binding": {type:"object",properties:{version:{type:"integer",minimum:1}},required:["version"],additionalProperties:false},
  "POST /api/auth/login": object({ email: string(320), password: string(1024) }, ["email", "password"]),
  "POST /api/auth/mfa-verify": object({ pendingToken: string(200), code }, ["pendingToken", "code"]),
  "POST /api/auth/recovery/request": object({ email: string(320) }, ["email"]),
  "POST /api/auth/recovery/reset": object({ token: string(200), password: string(1024) }, ["token", "password"]),
  "POST /api/mfa/setup": object({ replaceCode: code }),
  "POST /api/mfa/confirm": object({ code }, ["code"]),
  "POST /api/mfa/disable": object({ code }, ["code"]),
  "PUT /api/profile": object({ name: { type: "string" }, preferences: { type: "object" } }),
  "DELETE /api/privacy/history": object({ confirm: { type: "string" } }),
  "DELETE /api/privacy/account": object({ confirm: { type: "string" } }),
  "POST /api/agent": object({ input: { type: "string" }, journeyId: id, searchId: id, candidateId: id }),
  "POST /api/alerts/read": object({ ids: { type: "array", maxItems: 1000, items: { type: "string" } } }, ["ids"]),
  "POST /api/journeys/:id/state": object({ state: { type: "string" }, version: { type: "integer" } }),
  "POST /api/journeys/:id/claim": object({ reason: { type: "string" }, expensesCents: { type: "integer" } }),
  "PATCH /api/records/:kind/:id": object({ version: { type: "integer" } }),
  "POST /api/conversations/:id/turns": object({
    input: { type: "string" },
    clientTurnId: { type: "string", maxLength: 200 },
    expectedVersion: { type: "integer" },
    command: { type: "object" },
    async: { type: "boolean" },
  }),
  "POST /api/shopping/searches": object({ request: { type: "object" }, key: string(200) }),
  "PATCH /api/operator/reports/:id": object({ status: { type: "string" }, resolution: { type: "string" } }),
};
