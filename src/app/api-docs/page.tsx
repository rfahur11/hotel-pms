'use client';

import { useState } from 'react';
import { Play, FileCode2, ShieldCheck, Loader2 } from 'lucide-react';
import { OPENAPI_ENDPOINTS, type OpenApiEndpointExample } from '@/lib/openapi';

export default function ApiDocsPage() {
  const [selected, setSelected] = useState<OpenApiEndpointExample>(OPENAPI_ENDPOINTS[0]);
  const [pathInput, setPathInput] = useState(
    `${OPENAPI_ENDPOINTS[0].path}${OPENAPI_ENDPOINTS[0].sampleQuery ?? ''}`
  );
  const [bodyInput, setBodyInput] = useState(
    OPENAPI_ENDPOINTS[0].sampleBody
      ? JSON.stringify(OPENAPI_ENDPOINTS[0].sampleBody, null, 2)
      : ''
  );
  const [loading, setLoading] = useState(false);
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const [responseText, setResponseText] = useState<string>('');

  function selectEndpoint(ep: OpenApiEndpointExample) {
    setSelected(ep);
    setPathInput(`${ep.path}${ep.sampleQuery ?? ''}`);
    setBodyInput(ep.sampleBody ? JSON.stringify(ep.sampleBody, null, 2) : '');
    setStatusLine(null);
    setResponseText('');
  }

  async function executeRequest() {
    setLoading(true);
    setStatusLine(null);
    try {
      const res = await fetch(pathInput, {
        method: selected.method,
        headers:
          selected.method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
        body:
          selected.method === 'GET' || !bodyInput.trim() ? undefined : bodyInput,
      });
      setStatusLine(`HTTP ${res.status} ${res.statusText}`);
      const text = await res.text();
      try {
        setResponseText(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setResponseText(text);
      }
    } catch (err) {
      setStatusLine('NETWORK ERROR');
      setResponseText(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <FileCode2 className="h-5 w-5 text-slate-700" />
            <div>
              <h1 className="text-lg font-semibold">Hotel PMS API Explorer</h1>
              <p className="text-xs text-slate-500">
                OpenAPI 3.1 Interactive Console
              </p>
            </div>
          </div>
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            /api/openapi.json
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 p-6 lg:grid-cols-12">
        <aside className="space-y-2 lg:col-span-5">
          {OPENAPI_ENDPOINTS.map((ep) => {
            const active = ep.id === selected.id;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => selectEndpoint(ep)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  active
                    ? 'border-slate-900 bg-white shadow-sm'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    {ep.method}
                  </span>
                  <span className="text-xs font-medium text-slate-500">{ep.tag}</span>
                </div>
                <p className="mt-1.5 font-mono text-xs font-medium text-slate-800">
                  {ep.path}
                </p>
                <p className="mt-1 text-xs text-slate-600">{ep.summary}</p>
              </button>
            );
          })}
        </aside>

        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-slate-700" />
            <span>Auth Scope: {selected.auth}</span>
          </div>

          <div className="mt-4 flex gap-2">
            <span className="flex items-center rounded-md bg-slate-100 px-3 font-mono text-xs font-semibold text-slate-800">
              {selected.method}
            </span>
            <input
              type="text"
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={executeRequest}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Execute
            </button>
          </div>

          {selected.method !== 'GET' && (
            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">
                Request JSON Body
              </label>
              <textarea
                rows={8}
                value={bodyInput}
                onChange={(e) => setBodyInput(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-300 p-3 font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          )}

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Response</span>
              {statusLine && (
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                  {statusLine}
                </span>
              )}
            </div>
            <pre className="mt-2 max-h-96 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
              {responseText || 'Click Execute to inspect live response.'}
            </pre>
          </div>
        </section>
      </main>
    </div>
  );
}
