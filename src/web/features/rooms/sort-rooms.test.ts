import { describe, expect, it } from "vite-plus/test";

import { sortRooms } from "./sort-rooms";

describe("sortRooms", () => {
  it("puts the default room first, then the others in number order", () => {
    const rooms = [
      { name: "Salle 201", isDefault: false },
      { name: "Salle 1010", isDefault: false },
      { name: "Salle 102", isDefault: false },
      { name: "Salle d’études", isDefault: true },
    ];

    expect(sortRooms(rooms).map((room) => room.name)).toEqual([
      "Salle d’études",
      "Salle 102",
      "Salle 201",
      "Salle 1010",
    ]);
  });
});
