// An MCP server, so that AI models can find out whether it's Christmas.
//
// It has one tool, which answers in one word, just like the site.

var McpServer = require("@modelcontextprotocol/server").McpServer,
    createMcpHandler = require("@modelcontextprotocol/server").createMcpHandler,
    toNodeHandler = require("@modelcontextprotocol/node").toNodeHandler,
    z = require("zod"),
    moment = require("moment-timezone");

var Christmas = require("./public/js/christmas");

// The time zone and country have to be given, not guessed from the IP address.
// Requests often come from an AI company's servers, not from the person asking.
var input = z.object({
  timezone: z.string()
    .refine(function(name) { return !!moment.tz.zone(name); }, "Not a valid time zone.")
    .describe("The user's IANA time zone, such as America/New_York."),

  country: z.string()
    .regex(/^[A-Za-z]{2}$/, "Must be a two-letter country code.")
    .optional()
    .describe("The user's two-letter country code, such as FR, to answer in their language. Defaults to English.")
});

var isItChristmas = function(args) {
  // a Date with the day it is in that time zone, whatever the server's own is
  var now = moment.tz(args.timezone);
  var today = new Date(now.year(), now.month(), now.date());

  var answer = Christmas.answer((args.country || "US").toUpperCase(), today);
  return {content: [{type: "text", text: answer}]};
};

// called for every request, so nothing is remembered between them
var createServer = function() {
  var server = new McpServer({
    name: "isitchristmas",
    title: "Is It Christmas?",
    version: "1.0.0",
    websiteUrl: "https://isitchristmas.com"
  });

  server.registerTool("isitchristmas", {
    title: "Is It Christmas?",
    description: "Find out whether it's Christmas.",
    inputSchema: input,
    annotations: {title: "Is It Christmas?", readOnlyHint: true, openWorldHint: false}
  }, isItChristmas);

  return server;
};

var handler = toNodeHandler(createMcpHandler(createServer));

module.exports = function(req, res) {
  // people get a page about it, at the same address
  res.vary("Accept");
  if (req.method == "GET" && /text\/html/.test(req.get("Accept")))
    return res.render("mcp");

  // body-parser has already read the body
  handler(req, res, req.body);
};
