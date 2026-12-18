import { monlyceeAddressSchema } from "../auth";

export function parseIdentifiants(text: string) {
  const tokens = [
    ...new Set(
      text
        .split(/[\s,;]+/u)
        .map((token) => token.trim().toLowerCase())
        .filter((token) => token !== ""),
    ),
  ];

  const addresses: Array<string> = [];
  const invalid: Array<string> = [];

  for (const token of tokens) {
    const parsed = monlyceeAddressSchema.safeParse(token);

    if (parsed.success) {
      addresses.push(parsed.data);
    } else {
      invalid.push(token);
    }
  }

  return { addresses: [...new Set(addresses)], invalid };
}
