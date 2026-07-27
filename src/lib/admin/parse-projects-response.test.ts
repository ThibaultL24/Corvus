// src/lib/admin/parse-projects-response.test.ts
import { describe, expect, it } from "vitest";

import { parseProjectsResponse } from "./parse-projects-response";

describe("parseProjectsResponse", () => {
  it("extracts projects from the API response envelope", () => {
    const projects = [
      {
        id: "project-1",
        title: "Projet",
        imageUrl: "https://example.com/project.webp",
        createdAt: "2026-07-27T00:00:00.000Z",
      },
    ];

    expect(parseProjectsResponse({ projects })).toEqual(projects);
  });

  it("returns an empty array when the response is malformed", () => {
    expect(parseProjectsResponse({} as never)).toEqual([]);
    expect(parseProjectsResponse({ projects: "not-an-array" } as never)).toEqual([]);
  });
});
