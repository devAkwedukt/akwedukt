import { describe, expect, it } from "vitest";
import { diff } from "./model";
import {
  readableChanges,
  actionLabel,
  lifecycleNote,
  human,
  sameValue,
  matching,
  cleanEvents,
} from "../../../studio/plugins/audit/presentation";
import type { AuditEvent } from "./model";
describe("readable audit", () => {
  it("ignores nested key order without hiding text edits", () => {
    expect(
      diff({ content: [{ text: "A", marks: [] }] }, { content: [{ marks: [], text: "A" }] })
    ).toEqual([]);
    expect(diff({ content: [{ text: "A" }] }, { content: [{ text: "B" }] })).toHaveLength(1);
  });
  it("preserves array order and formatting differences", () => {
    expect(sameValue("[1,2]", "[2,1]")).toBe(false);
    expect(sameValue('{"marks":[]}', '{"marks":["strong"]}')).toBe(false);
  });
  it("renders portable text and slug without internal keys", () => {
    expect(
      human(
        JSON.stringify([
          {
            _type: "block",
            _key: "secret",
            children: [
              { _type: "span", text: "Hello " },
              { _type: "span", text: "Julia" },
            ],
          },
        ])
      )
    ).toBe("Hello Julia");
    expect(human('{"_type":"slug","current":"hello"}')).toBe("hello");
  });
  it("matches hidden values accent insensitively", () => {
    expect(matching("Zażółć gęślą", "zazolc")).toBe(true);
    expect(matching("old text", "xyz")).toBe(false);
  });
  it("removes old order-only changes but keeps lifecycle records", () => {
    const event = {
      id: "1",
      at: "2026-12-12T12:00:00Z",
      actorId: "a",
      actorName: "A",
      documentId: "d",
      documentType: "post",
      title: "T",
      source: "Sanity",
      action: "update",
      changes: [{ field: "excerpt", before: '{"a":1,"b":2}', after: '{"b":2,"a":1}' }],
    } satisfies AuditEvent;
    expect(cleanEvents([event])).toEqual([]);
    expect(cleanEvents([{ ...event, action: "publish" }])).toHaveLength(1);
  });
});

describe("media and lifecycle presentation", () => {
  const event = {
    id: "1",
    at: "2026-12-12T12:00:00Z",
    actorId: "a",
    actorName: "Julia",
    documentId: "drafts.post1",
    documentType: "post",
    title: "Test",
    source: "Sanity",
    action: "update",
    changes: [],
  } satisfies AuditEvent;
  it("shows one media row with filenames and keeps raw refs", () => {
    const e = {
      ...event,
      changes: [
        {
          field: "featuredMedia",
          before: "—",
          after: '{"asset":{"_ref":"image-abc-100x100-jpg"}}',
        },
        { field: "featuredMedia · pliki", before: "—", after: "photo.jpg (image-abc-100x100-jpg)" },
      ],
    };
    expect(readableChanges(e)).toEqual([
      { field: "featuredMedia", before: "—", after: "photo.jpg" },
    ]);
    expect(e.changes[1].after).toContain("image-abc");
  });
  it("preserves image captions alongside filenames", () => {
    const e = {
      ...event,
      changes: [
        {
          field: "featuredMedia",
          before: "—",
          after: '{"asset":{"_ref":"image-abc-100x100-jpg"},"alt":"Logo"}',
        },
        { field: "featuredMedia · pliki", before: "—", after: "photo.jpg (image-abc-100x100-jpg)" },
      ],
    };
    expect(readableChanges(e)[0].after).toContain("Opis zdjęcia: Logo");
  });
  it("does not claim complete document deletion or a click", () => {
    expect(
      actionLabel({
        ...event,
        action: "unpublish",
        documentId: "post1",
        changes: [{ field: "title", before: "Test", after: "—" }],
      })
    ).toBe("Usunięcie wersji opublikowanej");
    expect(actionLabel({ ...event, action: "create" })).toBe("Utworzenie szkicu");
  });
  it("notes temporal proximity only for same document and actor", () => {
    const deleted = { ...event, action: "delete" as const };
    const published = { ...event, id: "2", action: "publish" as const, documentId: "post1" };
    expect(lifecycleNote(deleted, [published])).toContain("informacja czasowa");
    expect(lifecycleNote(deleted, [{ ...published, actorId: "other" }])).toBe("");
    expect(lifecycleNote(deleted, [{ ...published, documentId: "other" }])).toBe("");
  });
});
