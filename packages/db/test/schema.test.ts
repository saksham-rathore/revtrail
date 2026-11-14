import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import * as schema from "../src/schema";

describe("database schema", () => {
  it("exports all initial tables", () => {
    expect(schema.user).toBeDefined();
    expect(schema.session).toBeDefined();
    expect(schema.account).toBeDefined();
    expect(schema.verification).toBeDefined();
    expect(schema.sites).toBeDefined();
    expect(schema.events).toBeDefined();
  });

  it("does not store an IP column on events", () => {
    const columns = getTableConfig(schema.events).columns.map((column) => column.name);

    expect(columns).not.toContain("ip");
    expect(columns).not.toContain("ip_address");
  });
});
