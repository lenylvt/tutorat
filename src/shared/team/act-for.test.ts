import { describe, expect, test } from "vite-plus/test";

import { findActForRoute } from "./act-for";

describe("findActForRoute", () => {
  test("fills the person's page with the first id of the call", () => {
    expect(findActForRoute("POST", "/api/lessons/lesson-1/cancel")).toEqual({
      summary: "annulé une séance pour vous",
      link: "/seances/lesson-1",
    });
  });

  test("matches a route with several ids", () => {
    expect(
      findActForRoute("PUT", "/api/conversations/chat-1/messages/message-1/reactions/like"),
    ).not.toBeNull();
  });

  test("tells the same path apart by its method", () => {
    expect(findActForRoute("POST", "/api/requests/request-1/decline")?.summary).toBe(
      "écarté une demande pour vous",
    );

    expect(findActForRoute("DELETE", "/api/requests/request-1/decline")?.summary).toBe(
      "remis une demande dans vos demandes reçues",
    );
  });

  test("refuses what is not on the list", () => {
    expect(findActForRoute("POST", "/api/conversations/chat-1/messages")).toBeNull();

    expect(findActForRoute("DELETE", "/api/lessons/lesson-1")).toBeNull();
  });

  test("never lets an id cross a slash", () => {
    expect(findActForRoute("POST", "/api/lessons/a/b/cancel")).toBeNull();
  });
});
