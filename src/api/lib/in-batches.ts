// D1 binds at most 100 parameters per statement: long id lists are queried in slices.
const SLICE = 80;

export async function inBatches<Id, Row>(
  ids: ReadonlyArray<Id>,
  load: (slice: Array<Id>) => Promise<Array<Row>>,
) {
  const rows: Array<Row> = [];

  for (let start = 0; start < ids.length; start += SLICE) {
    rows.push(...(await load(ids.slice(start, start + SLICE))));
  }

  return rows;
}
