"use client";

import { useState, type FormEvent } from "react";
import { Alert, Badge, Button, ConfirmModal, Empty, Explain, Loading, Modal, PageHeader, SearchBox, Table, Td, TextArea, TextField } from "@/components/ui";
import { api, ApiError, errMsg, fmtDate } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

interface Internship {
  id: string; name: string; organisation: string; duration: string; applyUrl: string; benefits: string; description: string; active: boolean; createdAt: string; seenCount: number;
}
const BLANK = { name: "", organisation: "", duration: "", applyUrl: "", benefits: "", description: "" };

export default function Page() {
  const { data, error, loading, reload } = useLoad<{ internships: Internship[] }>("/api/admin/internships");
  const [modal, setModal] = useState<null | { editing: Internship | null }>(null);
  const [remove, setRemove] = useState<Internship | null>(null);
  const [form, setForm] = useState(BLANK);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  function open(i: Internship | null) {
    setForm(i ? { name: i.name, organisation: i.organisation, duration: i.duration, applyUrl: i.applyUrl, benefits: i.benefits, description: i.description } : BLANK);
    setFields({});
    setMsg(null);
    setModal({ editing: i });
  }
  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setFields({});
    try {
      if (modal?.editing) await api(`/api/admin/internships/${modal.editing.id}`, { method: "PATCH", body: form });
      else await api("/api/admin/internships", { body: form });
      setNotice({ tone: "success", text: modal?.editing ? "Internship updated." : "Internship published. Students will see it in a pop-up the next time they sign in." });
      setModal(null);
      await reload();
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFields(err.fields);
      setMsg(errMsg(err));
    }
    setBusy(false);
  }

  async function toggle(i: Internship) {
    try {
      await api(`/api/admin/internships/${i.id}`, { method: "PATCH", body: { active: !i.active } });
      setNotice({ tone: "success", text: i.active ? `${i.name} is hidden from students.` : `${i.name} is visible to students again.` });
      await reload();
    } catch (err) {
      setNotice({ tone: "error", text: errMsg(err) });
    }
  }

  async function doRemove() {
    if (!remove) return;
    setBusy(true);
    try {
      await api(`/api/admin/internships/${remove.id}`, { method: "DELETE" });
      setNotice({ tone: "success", text: `${remove.name} was deleted.` });
      setRemove(null);
      await reload();
    } catch (err) {
      setNotice({ tone: "error", text: errMsg(err) });
    }
    setBusy(false);
  }

  if (loading) return <Loading />;
  if (error || !data) return <Alert>{error ?? "Internships could not be loaded."}</Alert>;
  const needle = search.trim().toLowerCase();
  const rows = needle ? data.internships.filter((i) => `${i.name} ${i.organisation}`.toLowerCase().includes(needle)) : data.internships;

  return (
    <div className="space-y-6">
      <PageHeader title="Internships" lead="Post internship opportunities for students. They appear in a pop-up when students sign in, and stay in their Internships page.">
        <Button onClick={() => open(null)}>Post an internship</Button>
      </PageHeader>
      <Explain label="How internships work" title="From your form to the students">
        <p>You fill in the details and paste the <strong>application link</strong> from the hosting organisation. MSVA does not collect applications: students press Apply and finish on that link.</p>
        <p>Every student sees a new internship once, in a pop-up at sign-in. It then stays on their <strong>Internships</strong> page for as long as it is visible.</p>
        <p>Use <strong>Hide</strong> when applications close. Hidden internships disappear from students&apos; pages but are kept here, so you can show them again.</p>
      </Explain>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      {data.internships.length === 0 ? (
        <Empty title="No internships yet">Post the first one and every student will see it when they next sign in.</Empty>
      ) : (
        <>
          <SearchBox label="Search internships by name or organisation" value={search} onChange={setSearch} count={rows.length} />
          <Table head={["Internship", "Duration", "Status", "Seen by", "Actions"]} caption="Internships">
            {rows.map((i) => (
              <tr key={i.id}>
                <Td>
                  <strong>{i.name}</strong>
                  <div className="text-muted">{i.organisation}</div>
                  <div className="text-xs text-muted">Posted {fmtDate(i.createdAt, false)}</div>
                </Td>
                <Td>{i.duration}</Td>
                <Td><Badge tone={i.active ? "ok" : "neutral"}>{i.active ? "Visible" : "Hidden"}</Badge></Td>
                <Td>{i.seenCount} student{i.seenCount === 1 ? "" : "s"}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    <Button variant="quiet" onClick={() => open(i)} aria-label={`Edit ${i.name}`}>Edit</Button>
                    <Button variant="quiet" onClick={() => toggle(i)} aria-label={`${i.active ? "Hide" : "Show"} ${i.name}`}>{i.active ? "Hide" : "Show"}</Button>
                    <Button variant="quiet" onClick={() => setRemove(i)} aria-label={`Delete ${i.name}`}>Delete</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        </>
      )}

      <Modal open={modal !== null} title={modal?.editing ? "Edit internship" : "Post an internship"} onClose={() => setModal(null)}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {msg && <Alert>{msg}</Alert>}
          <TextField label="Internship name" value={form.name} error={fields.name} onChange={set("name")} info="The role or programme title students will see, for example “Front-End Developer Intern”." />
          <TextField label="Hosting organisation" value={form.organisation} error={fields.organisation} onChange={set("organisation")} info="The company or institution that is offering the internship." />
          <TextField label="Duration" value={form.duration} error={fields.duration} onChange={set("duration")} placeholder="3 months" info="How long it lasts, in your own words: “3 months”, “6 weeks, part-time”." />
          <TextField label="Link to apply" type="url" inputMode="url" value={form.applyUrl} error={fields.applyUrl} onChange={set("applyUrl")} placeholder="https://…" info="The application page from the hosting organisation. The Apply button sends students here. A link without https:// is fixed for you." />
          <TextArea label="Benefits" value={form.benefits} error={fields.benefits} onChange={set("benefits")} info="What interns get, one per line: stipend, mentorship, certificate, remote work…" />
          <TextArea label="Description" value={form.description} error={fields.description} onChange={set("description")} rows={5} info="What the internship involves and who should apply: tasks, requirements and any deadline." />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" loading={busy}>{modal?.editing ? "Save changes" : "Publish internship"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={remove !== null}
        title={`Delete ${remove?.name ?? "internship"}?`}
        body={<p>Students will no longer see it. To keep it for later, use Hide instead. This cannot be undone.</p>}
        confirmLabel="Delete internship"
        danger
        busy={busy}
        onConfirm={doRemove}
        onClose={() => setRemove(null)}
      />
    </div>
  );
}
