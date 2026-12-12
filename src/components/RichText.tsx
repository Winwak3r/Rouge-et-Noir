import { Fragment, type ReactNode } from "react";

/**
 * Affiche un texte modifiable par les administrateurs : **gras**, *italique*, {variable},
 * ligne vide = nouveau paragraphe, lignes commençant par « - » = liste à puces.
 * Le texte est affiché comme du texte (jamais comme du HTML).
 */
export type TextVars = Record<string, ReactNode>;

const TOKEN = /(\*\*[^*]+?\*\*|\*[^*\s][^*]*?\*|\{[A-Za-z_][A-Za-z0-9_]*\})/g;

export function renderInline(src: string, vars: TextVars, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (const m of src.matchAll(TOKEN)) {
    const tok = m[0];
    const at = m.index ?? 0;
    if (at > last) out.push(src.slice(last, at));
    const key = `${keyPrefix}-${n++}`;
    if (tok.startsWith("**")) out.push(<strong key={key} className="text-noir">{renderInline(tok.slice(2, -2), vars, key)}</strong>);
    else if (tok.startsWith("*")) out.push(<em key={key}>{renderInline(tok.slice(1, -1), vars, key)}</em>);
    else {
      const name = tok.slice(1, -1);
      out.push(Object.prototype.hasOwnProperty.call(vars, name) ? <Fragment key={key}>{vars[name]}</Fragment> : tok);
    }
    last = at + tok.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

const BULLET = /^\s*[-•]\s+/;

export function RichText({
  text,
  vars,
  className = "text-sm text-neutral-700",
  listClassName = "list-disc space-y-1.5 pl-5",
}: {
  text: string;
  vars: TextVars;
  className?: string;
  listClassName?: string;
}) {
  const blocks = text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.split("\n").filter((l) => l.trim() !== ""))
    .filter((b) => b.length > 0);
  return (
    <>
      {blocks.map((lines, bi) => {
        if (lines.every((l) => BULLET.test(l)))
          return (
            <ul key={bi} className={`${listClassName} ${className}`}>
              {lines.map((l, li) => (
                <li key={li}>{renderInline(l.replace(BULLET, ""), vars, `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        return (
          <p key={bi} className={className}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(l, vars, `${bi}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
