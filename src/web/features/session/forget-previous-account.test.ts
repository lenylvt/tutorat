import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vite-plus/test";
import { forgetPreviousAccount } from "./forget-previous-account";

it("lets the pending sign-in link finish when the session changes and clears private queries", async () => {
  const client = new QueryClient();

  client.setQueryData(["session"], { viewer: null });

  client.setQueryData(["team"], ["private"]);

  const unsubscribe = forgetPreviousAccount(client);

  const result = await client.fetchQuery({
    queryKey: ["magic-link", "token"],
    queryFn: async () => {
      await Promise.resolve();

      client.setQueryData(["session"], { viewer: { id: "new" } });

      return true;
    },
  });

  expect(result).toBe(true);
  expect(client.getQueryData(["team"])).toBeUndefined();

  client.setQueryData(["session"], { viewer: null });

  expect(client.getQueryData(["magic-link", "token"])).toBeUndefined();

  unsubscribe();

  client.clear();
});
