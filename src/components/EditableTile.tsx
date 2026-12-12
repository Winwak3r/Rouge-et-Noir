import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { SITE_TEXTS, type FieldOf, type TextFieldDef, type TextTileDef, type TileId } from "@/lib/site-texts";
import { tileTexts } from "@/lib/site-texts-db";
import { RichText, renderInline, type TextVars } from "./RichText";
import { Srfc } from "./Srfc";
import { TileEditor } from "./TileEditor";

export interface TileText<T extends TileId> {
  /** Texte en ligne (titre, libellé) : sans paragraphe. */
  inline: (field: FieldOf<T>) => ReactNode;
  /** Texte en paragraphes / puces. */
  rich: (field: FieldOf<T>, className?: string, listClassName?: string) => ReactNode;
  /** Texte brut, tel qu'enregistré (variables non remplacées). */
  raw: (field: FieldOf<T>) => string;
}

/**
 * Tuile dont les textes sont modifiables par les administrateurs : un petit crayon en haut à droite
 * ouvre la fenêtre de modification. Les autres visiteurs voient la tuile normalement.
 */
export async function EditableTile<T extends TileId>({
  id,
  vars = {},
  as: Tag = "section",
  className = "card space-y-3",
  htmlId,
  children,
}: {
  id: T;
  vars?: TextVars;
  as?: "section" | "div" | "article";
  className?: string;
  htmlId?: string;
  children: (t: TileText<T>) => ReactNode;
}) {
  const [values, user] = await Promise.all([tileTexts(id), getCurrentUser()]);
  const allVars: TextVars = { SRFC: <Srfc />, ...vars };
  const t: TileText<T> = {
    inline: (f) => renderInline(values[f] ?? "", allVars, f),
    rich: (f, cls, list) => <RichText text={values[f] ?? ""} vars={allVars} className={cls} listClassName={list} />,
    raw: (f) => values[f] ?? "",
  };
  const def = SITE_TEXTS[id] as TextTileDef;
  const isAdmin = user?.role === "ADMIN";
  return (
    <Tag id={htmlId} className={`relative ${className}`}>
      {/* Crayon placé en premier : les marges de « space-y » ne changent pas pour la dernière ligne de la tuile */}
      {isAdmin && (
        <TileEditor
          id={id}
          name={def.name}
          fields={Object.entries(def.fields as Record<string, TextFieldDef>).map(([name, f]) => ({
            name,
            label: f.label,
            value: values[name] ?? f.default,
            original: f.default,
            inline: !!f.inline,
          }))}
          vars={Object.entries(def.vars ?? {}).map(([name, desc]) => ({ name, desc }))}
        />
      )}
      {children(t)}
    </Tag>
  );
}
