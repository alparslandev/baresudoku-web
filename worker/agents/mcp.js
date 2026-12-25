const STATELESS_VERSION = '2026-07-28';
const HANDSHAKE_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const SUPPORTED_VERSIONS = [STATELESS_VERSION, ...HANDSHAKE_VERSIONS];
const VERSION_META = 'io.modelcontextprotocol/protocolVersion';
const CAPABILITIES_META = 'io.modelcontextprotocol/clientCapabilities';
const SERVER_INFO_META = 'io.modelcontextprotocol/serverInfo';
const TOOL_LIST_TTL_MS = 3600e3;
const MAX_BODY_BYTES = 64 * 1024;
const ENCODED_HEADER = /^=\?base64\?([A-Za-z0-9+/]*={0,2})\?=$/;

const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const INTERNAL_ERROR = -32603;
const HEADER_MISMATCH = -32020;
const UNSUPPORTED_VERSION = -32022;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id, Last-Event-ID',
  'Access-Control-Max-Age': '86400'
};

export class InvalidToolInput extends Error {}

class RpcFailure extends Error {
  constructor(status, code, message, data) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

function failureResponse(failure, id) {
  const error = { code: failure.code, message: failure.message };
  if (failure.data) error.data = failure.data;
  return jsonResponse(failure.status, id === undefined ? { jsonrpc: '2.0', error } : { jsonrpc: '2.0', id, error });
}

function parseRequest(text) {
  let message;
  try {
    message = JSON.parse(text);
  } catch (error) {
    throw new RpcFailure(400, PARSE_ERROR, 'Parse error: the body is not valid JSON');
  }
  if (!isObject(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    throw new RpcFailure(400, INVALID_REQUEST, 'Invalid request: send one JSON-RPC 2.0 request or notification');
  }
  const { id, method, params } = message;
  if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') throw new RpcFailure(400, INVALID_REQUEST, 'Invalid request: id must be a string or a number');
  if (params !== undefined && !isObject(params)) throw new RpcFailure(400, INVALID_PARAMS, 'Invalid params: params must be an object');
  return { id, method, params: params ?? {} };
}

function decodedHeader(value) {
  const encoded = ENCODED_HEADER.exec(value);
  if (!encoded) return value;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(encoded[1]), character => character.charCodeAt(0)));
  } catch (error) {
    return null;
  }
}

function requireMatchingHeader(headers, name, expected) {
  const value = headers.get(name);
  if (value === null) throw new RpcFailure(400, HEADER_MISMATCH, `Header mismatch: ${name} header is required`);
  if (decodedHeader(value) !== expected) throw new RpcFailure(400, HEADER_MISMATCH, `Header mismatch: ${name} header does not match the request body`);
}

function usesStatelessProtocol(headers, { method, params }) {
  if (method === 'initialize') return false;
  const headerVersion = headers.get('mcp-protocol-version');
  const metaVersion = isObject(params._meta) ? params._meta[VERSION_META] : undefined;
  const declared = typeof metaVersion === 'string' ? metaVersion : headerVersion;
  if (declared !== null && !SUPPORTED_VERSIONS.includes(declared)) {
    throw new RpcFailure(400, UNSUPPORTED_VERSION, 'Unsupported protocol version', { supported: SUPPORTED_VERSIONS, requested: declared });
  }
  return metaVersion !== undefined || headerVersion === STATELESS_VERSION || method === 'server/discover';
}

function checkStatelessRequest(headers, { method, params }) {
  const meta = isObject(params._meta) ? params._meta : {};
  if (typeof meta[VERSION_META] !== 'string') throw new RpcFailure(400, INVALID_PARAMS, `Invalid params: _meta["${VERSION_META}"] is required`);
  if (!isObject(meta[CAPABILITIES_META])) throw new RpcFailure(400, INVALID_PARAMS, `Invalid params: _meta["${CAPABILITIES_META}"] is required`);
  requireMatchingHeader(headers, 'MCP-Protocol-Version', meta[VERSION_META]);
  requireMatchingHeader(headers, 'Mcp-Method', method);
  if (method === 'tools/call') requireMatchingHeader(headers, 'Mcp-Name', params.name);
}

async function toolResult(server, { name, arguments: input = {} }) {
  if (typeof name !== 'string' || !server.tools.some(tool => tool.name === name)) throw new RpcFailure(200, INVALID_PARAMS, `Unknown tool: ${String(name)}`);
  if (!isObject(input)) throw new RpcFailure(200, INVALID_PARAMS, 'Invalid params: arguments must be an object');
  try {
    return await server.callTool(name, input);
  } catch (error) {
    if (error instanceof InvalidToolInput) return { content: [{ type: 'text', text: error.message }], isError: true };
    console.error('[agents:toolResult]', name, error);
    return { content: [{ type: 'text', text: 'The tool failed. Try again in a minute.' }], isError: true };
  }
}

async function statelessResult(server, { method, params }) {
  const complete = { resultType: 'complete', _meta: { [SERVER_INFO_META]: server.info } };
  const cacheable = { ttlMs: TOOL_LIST_TTL_MS, cacheScope: 'public' };
  if (method === 'server/discover') return { ...complete, ...cacheable, supportedVersions: SUPPORTED_VERSIONS, capabilities: { tools: {} }, instructions: server.instructions };
  if (method === 'tools/list') return { ...complete, ...cacheable, tools: server.tools };
  if (method === 'tools/call') return { ...complete, ...(await toolResult(server, params)) };
  throw new RpcFailure(404, METHOD_NOT_FOUND, `Method not found: ${method}`);
}

async function handshakeResult(server, { method, params }) {
  if (method === 'initialize') {
    const protocolVersion = HANDSHAKE_VERSIONS.find(version => version === params.protocolVersion) ?? HANDSHAKE_VERSIONS[0];
    return { protocolVersion, capabilities: { tools: {} }, serverInfo: server.info, instructions: server.instructions };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: server.tools };
  if (method === 'tools/call') return toolResult(server, params);
  throw new RpcFailure(200, METHOD_NOT_FOUND, `Method not found: ${method}`);
}

async function answered(request, server) {
  let id;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) throw new RpcFailure(413, INVALID_REQUEST, 'Invalid request: the body is too large');
    const rpc = parseRequest(text);
    id = rpc.id;
    const stateless = usesStatelessProtocol(request.headers, rpc);
    if (id === undefined) return new Response(null, { status: 202, headers: CORS_HEADERS });
    if (stateless) checkStatelessRequest(request.headers, rpc);
    const result = stateless ? await statelessResult(server, rpc) : await handshakeResult(server, rpc);
    return jsonResponse(200, { jsonrpc: '2.0', id, result });
  } catch (error) {
    if (error instanceof RpcFailure) return failureResponse(error, id);
    console.error('[agents:mcp]', error);
    return failureResponse(new RpcFailure(500, INTERNAL_ERROR, 'Internal error'), id);
  }
}

export async function mcpResponse(request, server) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method === 'POST') return answered(request, server);
  return new Response(null, { status: 405, headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' } });
}
