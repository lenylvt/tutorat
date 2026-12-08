import { describe, expect, it } from "vite-plus/test";

import { toCsv } from "./to-csv";

describe("toCsv", () => {
  it("writes semicolon rows with Windows line ends after a byte order mark", () => {
    expect(toCsv(["Nom", "Séances"], [["Inès", 3]])).toBe("﻿Nom;Séances\r\nInès;3\r\n");
  });

  it("quotes cells holding a separator, a quote or a line break", () => {
    expect(toCsv(["Message"], [["a;b"], ['dit "oui"'], ["deux\nlignes"]])).toBe(
      '﻿Message\r\n"a;b"\r\n"dit ""oui"""\r\n"deux\nlignes"\r\n',
    );
  });

  it("keeps formula-looking text as text and leaves empty cells empty", () => {
    expect(toCsv(["Nom", "Classe"], [["=1+1", null]])).toBe("﻿Nom;Classe\r\n'=1+1;\r\n");
  });
});
