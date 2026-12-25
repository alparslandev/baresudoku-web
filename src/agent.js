(function () {
  var tools = {{TOOLS}};
  function call(name, input) {
    return fetch('/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: name, arguments: input || {} } })
    }).then(function (response) { return response.json(); }).then(function (reply) {
      if (reply.error) throw new Error(reply.error.message);
      var text = reply.result.content.map(function (part) { return part.text; }).join('\n');
      if (reply.result.isError) throw new Error(text);
      return { content: reply.result.content };
    });
  }
  function register(tool) {
    var execute = function (input) { return call(tool.name, input); };
    var manager = window.toolManager;
    if (manager && manager.registerTool) {
      return manager.registerTool({ name: tool.name, naturalLanguageProperties: { title: tool.title, description: tool.description, inputSchema: tool.inputSchema, outputSchema: { type: 'object' }, annotations: tool.annotations }, execute: execute });
    }
    var context = document.modelContext || navigator.modelContext;
    if (!context || !context.registerTool) return null;
    return context.registerTool({ name: tool.name, title: tool.title, description: tool.description, inputSchema: tool.inputSchema, annotations: tool.annotations, execute: execute });
  }
  tools.forEach(function (tool) {
    Promise.resolve().then(function () { return register(tool); }).catch(function (error) { console.error('[agent:register]', tool.name, error); });
  });
})();
