import { describe, expect, it } from "vitest";
import { diff } from "./model";
import {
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
