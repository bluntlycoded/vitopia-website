"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink } from "lucide-react";
import { Pic } from "@/components/shared/Pic";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { useForm, type Control, type UseFormReturn } from "react-hook-form";
import { deleteRecord, saveRecord, saveRegistration, saveSetting, type Result } from "@/app/admin/actions";
import type { MediaRow, Options } from "@/lib/admin/data";
import { GENERAL_FIELDS, HOMEPAGE_FIELDS, MENU_FIELDS, REGISTRATION_FIELDS, resource, type Field } from "@/lib/admin/resources";
import { registrationSchema, schemaFor, slugify, type FormValues } from "@/lib/admin/schema";
import { formatIst, istToUtc } from "@/lib/time";
import { ActionButton, useAsks, useToast, useViewOnly } from "./Chrome";
import { MediaPicker } from "./MediaPicker";

export type Target = { kind: "record"; resource: string; id: string | null; seen: string | null } | { kind: "setting"; key: "homepage" | "general" | "menu" } | { kind: "registration"; eventId: string | null };
const fieldsFor = (t: Target): Field[] => (t.kind === "record" ? resource(t.resource)!.fields : t.kind === "registration" ? REGISTRATION_FIELDS : { homepage: HOMEPAGE_FIELDS, general: GENERAL_FIELDS, menu: MENU_FIELDS }[t.key]);

interface Props { target: Target; values: FormValues; options?: Options; media?: MediaRow[]; view?: string; back?: string }
export function RecordForm(p: Props) { return useViewOnly() ? <Sheet {...p} /> : <Editor {...p} />; }

/** The same fields as plain text, for a Viewer. */
function Sheet({ target, values, options, media, view }: Props) {
  const say = (f: Field) => {
    const v = values[f.name];
    if (f.type === "bool") return v ? "Yes" : "No";
    if (!v) return <span className="quiet">Not filled in</span>;
    if (f.type === "datetime") return `${formatIst(istToUtc(String(v))!, "dateTime")} (IST)`;
    if (f.type === "media") { const m = media?.find((x) => x.id === v); return m ? <Pic src={m.url} alt={m.alt} width={m.width} height={m.height} sizes="160px" /> : "Picture chosen"; }
    return (f.ref ? options?.[f.ref] : f.options)?.find((o) => o.value === v)?.label ?? String(v);
  };
  return <div className="record"><dl className="grid sheet">{fieldsFor(target).map((f) => <div key={f.name} className={f.wide ? "wide" : undefined}><dt>{f.label}</dt><dd>{say(f)}</dd></div>)}</dl>{view && <SeeIt view={view} />}</div>;
}
const SeeIt = ({ view }: { view: string }) => <a className="b" href={view} target="_blank">See it on the site <ExternalLink size={15} aria-hidden /></a>;

function Editor({ target, values, options, media, view, back }: Props) {
  const fields = fieldsFor(target);
  const schema = useMemo(() => (target.kind === "registration" ? registrationSchema : schemaFor(fieldsFor(target))), [target]);
  const form = useForm<FormValues>({ defaultValues: values, resolver: zodResolver(schema as never) as never });
  const { formState: { errors, isSubmitting, isDirty } } = form;
  const toast = useToast(), router = useRouter(), asks = useAsks();
  const send = form.handleSubmit(async () => {
    const v = form.getValues(); // the server parses the raw values again with the same schema
    let r: Result;
    try { r = target.kind === "record" ? await saveRecord(target.resource, target.id, v, target.seen) : target.kind === "registration" ? await saveRegistration(target.eventId, v) : await saveSetting(target.key, v); }
    catch { r = { ok: false, message: "The server did not answer. Your changes are still here, so try again." }; }
    toast(r);
    for (const [k, message] of Object.entries(r.fields ?? {})) form.setError(k, { message });
    if (!r.ok) return;
    if (r.waiting) { // nothing is saved yet, so the form goes back to what is on the website, and the request shows above it
      form.reset(values);
      if (target.kind === "record" && !target.id) router.push(back ?? `/vitapadmins/${target.resource}`);
      return router.refresh();
    }
    form.reset(v);
    if (target.kind === "record" && !target.id && r.id) router.push(`${back ?? `/vitapadmins/${target.resource}`}/${r.id}`);
    router.refresh();
  }, () => toast({ ok: false, message: "Some fields need attention." }));
  const r = target.kind === "record" ? resource(target.resource)! : null;
  return <form onSubmit={send} noValidate className="record">
    <div className="grid">{fields.map((f) => <FieldInput key={f.name} f={f} form={form} options={options} media={media} isNew={target.kind === "record" && !target.id} error={errors[f.name]?.message as string | undefined} />)}</div>
    <div className="savebar"><button className="b main" disabled={isSubmitting}>{isSubmitting ? "Saving" : target.kind === "record" && !target.id ? `Add ${r!.one}` : asks ? "Send for approval" : "Save changes"}</button>{isDirty && <span>Unsaved changes</span>}
      {view && <SeeIt view={view} />}
      {target.kind === "record" && target.id && <ActionButton className="danger push" run={() => deleteRecord(target.resource, target.id!)} then={back ?? `/vitapadmins/${target.resource}`} confirm={{ title: `Delete this ${r!.one}?`, body: `It disappears from the website straight away. ${r!.undo ?? "You can bring it back from Preview and publishing."}`, yes: "Delete" }}>Delete</ActionButton>}
    </div></form>;
}

function FieldInput({ f, form, error, options, media, isNew }: { f: Field; form: UseFormReturn<FormValues>; error?: string; options?: Options; media?: MediaRow[]; isNew: boolean }) {
  const id = `f-${f.name}`, reg = form.register(f.name), describe = [f.help && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const common = { id, "aria-invalid": !!error || undefined, "aria-describedby": describe, ...reg };
  const list = f.ref ? options?.[f.ref] ?? [] : f.options ?? [];
  let input;
  if (f.type === "textarea") input = <textarea rows={f.name === "description" || f.name === "rules" || f.name === "aboutBody" ? 7 : 3} {...common} />;
  else if (f.type === "select" || f.type === "ref") input = <select {...common}>{f.type === "ref" && <option value="">{f.required ? "Choose one" : "None"}</option>}{list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  else if (f.type === "bool") input = <span className="switch"><input type="checkbox" role="switch" {...common} /></span>;
  else if (f.type === "media") input = <MediaPicker id={id} control={form.control as Control<FormValues>} name={f.name} media={media ?? []} />;
  else input = <input type={f.type === "datetime" ? "datetime-local" : f.type === "number" ? "text" : f.type === "email" || f.type === "tel" ? f.type : "text"} inputMode={f.type === "number" ? "numeric" : f.type === "link" ? "url" : undefined} {...common} onChange={(e) => {
    void reg.onChange(e);
    const follow = isNew && resourceSlug(form, f.name); // a new record's web address follows its title until someone edits it
    if (follow) form.setValue("slug", slugify(e.target.value));
  }} />;
  return <div className={`field ${f.wide ? "wide" : ""} ${f.type === "bool" ? "bool" : ""}`}><label htmlFor={id}>{f.label}{f.required && <span className="req"> (required)</span>}{f.type === "datetime" && <span className="req"> (IST)</span>}</label>{input}{f.help && <small id={`${id}-h`}>{f.help}</small>}{error && <small id={`${id}-e`} className="err">{error}</small>}</div>;
}
function resourceSlug(form: UseFormReturn<FormValues>, name: string) {
  return (name === "title" || name === "name") && "slug" in form.getValues() && !form.getFieldState("slug").isTouched;
}
