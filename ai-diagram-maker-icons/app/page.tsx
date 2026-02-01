export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="max-w-4xl w-full">
        <h1 className="text-4xl font-bold mb-8">Icon Search Tool API</h1>
        
        <p className="text-lg mb-6">
          Welcome to the Icon Search Tool API. This service provides fast, searchable access to icon metadata for diagram generation.
        </p>

        <div className="space-y-4">
          <section>
            <h2 className="text-2xl font-semibold mb-2">API Endpoints</h2>
            <ul className="list-disc list-inside space-y-2">
              <li><code className="bg-gray-100 px-2 py-1 rounded">POST /api/icons/search</code> - Search icons by keywords</li>
              <li><code className="bg-gray-100 px-2 py-1 rounded">GET /api/icons/[id]</code> - Get icon by ID</li>
              <li><code className="bg-gray-100 px-2 py-1 rounded">GET /api/categories</code> - List all categories</li>
              <li><code className="bg-gray-100 px-2 py-1 rounded">GET /api/health</code> - Health check</li>
            </ul>
          </section>

          <section className="mt-6">
            <h2 className="text-2xl font-semibold mb-2">Authentication</h2>
            <p>All API requests require an API key passed via the <code className="bg-gray-100 px-2 py-1 rounded">x-api-key</code> header.</p>
          </section>

          <section className="mt-6">
            <h2 className="text-2xl font-semibold mb-2">Documentation</h2>
            <p>
              For detailed API documentation, see{" "}
              <a href="/docs/api.md" className="text-blue-600 hover:underline">
                API Documentation
              </a>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
