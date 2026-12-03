import Link from 'next/link';
import { highlight } from 'fumadocs-core/highlight';
import { ChevronRight, KeyRound } from 'lucide-react';
import { CopyButton } from './page-parts';
import { BASE_URL, curlOf, example, fieldsOf, idPrefixOf, operation, resolve, successOf, typeLabel, type Field, type Method, type Parameter } from '@/lib/api-spec';

// Statuses that map to exactly one error code link to its row; the rest to the Errors page.
const ONE_CODE: Record<string, string> = { '401': 'unauthorized', '403': 'forbidden', '404': 'not_found', '429': 'rate_limited' };

async function Code({ code, lang, label }: { code: string; lang: string; label: string }) {
  const rendered = await highlight(code, { lang, themes: { light: 'github-dark', dark: 'github-dark' } });
  return (
    <figure className="code">
      <figcaption className="code-head"><span>{label}</span><CopyButton text={code} label="Copy code" /></figcaption>
      {rendered}
    </figure>
  );
}

function FieldRows({ fields, response }: { fields: Field[]; response?: boolean }) {
  return (
    <ul className="fields">
      {fields.map((f) => (
        <li key={f.name} className="field">
          <div className="field-head">
            <code className="field-name">{f.name}</code>
            <span className="field-type">{f.type}{f.nullable && ' | null'}</span>
            {f.required && !response && <span className="field-req">required</span>}
            {response && !f.required && <span className="field-type">optional</span>}
          </div>
          {f.description && <p className="field-desc">{f.description}</p>}
          {f.values && <p className="field-values">One of {f.values.map((v, i) => <span key={v}>{i > 0 && ', '}<code>{v}</code></span>)}</p>}
          {f.limits && <p className="field-limits">{f.limits}</p>}
          {f.children && f.children.length > 0 && (
            <details className="field-children">
              <summary><ChevronRight size={14} aria-hidden="true" />{f.children.length} fields in <code>{f.name}</code></summary>
              <FieldRows fields={f.children} response={response} />
            </details>
          )}
          {f.variants?.map((v) => (
            <details key={v.label} className="field-children">
              <summary><ChevronRight size={14} aria-hidden="true" />{v.label}</summary>
              <FieldRows fields={v.fields} response={response} />
            </details>
          ))}
        </li>
      ))}
    </ul>
  );
}

const paramField = (p: Parameter): Field => {
  const s = resolve(p.schema);
  return { name: p.name, type: typeLabel(s), required: Boolean(p.required), nullable: false, description: p.description ?? s.description, values: s.enum?.map(String) };
};

/** One API reference page, rendered from openapi.json: what to send on the left, a sample call and reply on the right. */
export async function ApiOperation({ path, method }: { path: string; method: Method }) {
  const op = operation(path, method);
  if (!op) return null;
  const params = op.parameters ?? [];
  const groups = (['path', 'query', 'header'] as const).map((where) => [where, params.filter((p) => p.in === where)] as const).filter(([, list]) => list.length);
  const bodies = Object.entries(op.requestBody?.content ?? {});
  const ok = successOf(op);
  const errors = Object.entries(op.responses).filter(([code]) => !code.startsWith('2'));

  return (
    <div className="api-op">
      <div className="api-main">
        <div className="api-line">
          <span className={`verb verb-${method}`}>{method.toUpperCase()}</span>
          <code>{BASE_URL}{path}</code>
        </div>
        {op['x-scope'] && (
          <p className="api-scope"><KeyRound size={14} aria-hidden="true" />Needs an API key with the <code>{op['x-scope']}</code> scope. See <Link href="/security">Security</Link>.</p>
        )}

        {groups.map(([where, list]) => (
          <section key={where}>
            <h2>{where === 'path' ? 'Path parameters' : where === 'query' ? 'Query parameters' : 'Headers'}</h2>
            <FieldRows fields={list.map(paramField)} />
          </section>
        ))}

        {bodies.map(([type, { schema }], i) => (
          <section key={type}>
            <h2>{i === 0 ? 'Request body' : 'Or send'} <span className="api-ctype">{type}</span></h2>
            <FieldRows fields={fieldsOf(schema)} />
          </section>
        ))}

        {ok && (
          <section>
            <h2>Returns <span className="api-status api-status-ok">{ok.status}</span></h2>
            <p>{ok.description}</p>
            {ok.schema && <FieldRows fields={fieldsOf(ok.schema)} response />}
          </section>
        )}

        {errors.length > 0 && (
          <section>
            <h2>Errors</h2>
            <div className="table-wrap">
              <table>
                <tbody>
                  {errors.map(([code, res]) => (
                    <tr key={code}>
                      <td><span className="api-status">{code}</span></td>
                      <td>{res.description} <Link href={ONE_CODE[code] ? `/errors#${ONE_CODE[code]}` : '/errors'}>Codes</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <aside className="api-side">
        <Code code={curlOf(path, method, op)} lang="bash" label="Request" />
        {ok?.schema ? <Code code={JSON.stringify(example(ok.schema, '', 0, idPrefixOf(path)), null, 2)} lang="json" label={`Response ${ok.status}`} /> : ok && <p className="api-empty">{ok.status}: no body.</p>}
      </aside>
    </div>
  );
}
