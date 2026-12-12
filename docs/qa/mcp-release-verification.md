# Clarimeld public MCP endpoint

Hostinger Business web hosting can run the endpoint using its existing PHP runtime. The endpoint returns JSON over Streamable HTTP and needs no service process, database, or session storage. It exposes three fixed public resources for products, contact, and website documents.

The requested /.well-known/mcp/server-card.json path follows the original SEP-1649 discovery draft. The card and mcp.php ship together. This endpoint negotiates protocol revision 2025-11-25. The schema for the published card is available alongside it. Serve the existing contact API with its current access rules.

Use the publishing guide to build and review one deploy revision containing both files. After an authorized release, run node scripts/check-mcp-http.mjs against the host to confirm the card resolves and the endpoint runs on PHP. The preview checks Apache and PHP. Check the same response fields and headers on Hostinger before confirming the live release.

- [Hostinger PHP support](https://www.hostinger.com/support/which-programming-languages-and-frameworks-are-supported-at-hostinger/)
- [MCP Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
- [Original Server Card proposal](https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1649)
- [Successor Server Card proposal](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/seps/2127-mcp-server-cards.md)
