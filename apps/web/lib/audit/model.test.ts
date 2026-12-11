import { describe, it, expect } from "vitest";
import { actionFor, diff, redact, groupEvents, searchEvents, type AuditEvent } from "./model";
import { isAdminProject } from "./auth";
const event = (id: string, at: string, extra: Partial<AuditEvent> = {}): AuditEvent => ({
  id,
  at,
  actorId: "anna",
  actorName: "Anna",
  documentId: "drafts.post1",
  documentType: "post",
  title: "Artykuł",
  action: "update",
  source: "Sanity",
  changes: [{ field: "title", before: "a", after: id }],
  ...extra,
});
describe("audit", () => {
  it("groups a coherent edit and preserves initial and final values", () => {
    const result = groupEvents([
      event("b", "2026-12-11T10:00:00Z"),
      event("c", "2026-12-11T10:01:00Z"),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].changes[0]).toEqual({ field: "title", before: "a", after: "c" });
  });
  it("publication is a boundary and different actors remain separate", () => {
    const result = groupEvents([
      event("b", "2026-12-11T10:00:00Z"),
      event("p", "2026-12-11T10:01:00Z", { action: "publish" }),
      event("c", "2026-12-11T10:02:00Z"),
      event("d", "2026-12-11T10:03:00Z", { actorId: "julia" }),
    ]);
    expect(result).toHaveLength(4);
  });
  it("inactivity and Warsaw midnight split edits", () => {
    expect(
      groupEvents([event("b", "2026-12-11T10:00:00Z"), event("c", "2026-12-11T10:06:00Z")])
    ).toHaveLength(2);
    expect(
      groupEvents([event("b", "2026-12-11T22:59:00Z"), event("c", "2026-12-11T23:01:00Z")])
    ).toHaveLength(2);
  });
  it("ignores revision-only writes", () =>
    expect(diff({ _rev: "a", title: "same" }, { _rev: "b", title: "same" })).toEqual([]));
  it("redacts nested credentials and token query strings", () => {
    expect(
      redact({
        secret: "do-not-store",
        nested: { apiKey: "never", link: "https://example.test/?access_token=123" },
      })
    ).toEqual({
      secret: "[UKRYTO]",
      nested: { apiKey: "[UKRYTO]", link: "https://example.test/?access_token=[UKRYTO]" },
    });
    expect(diff({ password: "a" }, { password: "b" })).toEqual([]);
  });
  it("searches collapsed old values, ignores Polish accents and retains all matches", () => {
    const data = [
      event("1", "2026-12-11T10:00:00Z", {
        changes: [{ field: "body", before: "Łódź dawna", after: "nowa" }],
      }),
      event("2", "2026-12-11T10:00:01Z", { title: "Łódź" }),
    ];
    expect(searchEvents(data, "lodz", "")).toHaveLength(2);
    expect(searchEvents(data, "lodz", "julia")).toHaveLength(0);
  });
  it("classifies media and draft changes without calling upload a publication", () => {
    expect(actionFor(null, { _id: "image-test", _type: "sanity.imageAsset" })).toBe("create");
    expect(actionFor({ _id: "drafts.a" }, null)).toBe("delete");
    expect(actionFor({ _id: "a" }, null)).toBe("unpublish");
  });
  it("fails closed for editors, robots and forged user identifiers", () => {
    expect(
      isAdminProject({
        members: [{ isCurrentUser: true, isRobot: false, roles: [{ name: "administrator" }] }],
      })
    ).toBe(true);
    expect(
      isAdminProject({
        members: [
          { isCurrentUser: true, isRobot: false, roles: [{ name: "editor" }] },
          { isCurrentUser: false, isRobot: false, roles: [{ name: "administrator" }] },
        ],
      })
    ).toBe(false);
    expect(
      isAdminProject({
        members: [{ isCurrentUser: true, isRobot: true, roles: [{ name: "administrator" }] }],
      })
    ).toBe(false);
    expect(isAdminProject({})).toBe(false);
  });
});

describe("audit network authorization", () => {
  it("only accepts an exact configured Studio origin", async () => {
    const { cors } = await import("./auth");
    const cfg = { origins: ["https://test.sanity.studio"] } as import("./store").AuditConfig;
    expect(
      cors(
        new Request("https://api.test", { headers: { Origin: "https://test.sanity.studio" } }),
        cfg
      )
    ).not.toBeNull();
    expect(
      cors(
        new Request("https://api.test", {
          headers: { Origin: "https://test.sanity.studio.evil.test" },
        }),
        cfg
      )
    ).toBeNull();
  });
});
