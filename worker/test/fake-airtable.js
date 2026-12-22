/* A small in-memory stand-in for the parts of the Airtable API the Worker uses. */
export function fakeAirtable(tables) {
  let n = 0;
  const calls = [];
  async function fetch(input, init = {}) {
    const url = new URL(input);
    const [, , , table] = url.pathname.split('/');
    calls.push(`${init.method || 'GET'} ${table}`);
    if (init.method === 'PATCH') {
      const { records, performUpsert } = JSON.parse(init.body);
      const [key] = performUpsert.fieldsToMergeOn;
      const saved = records.map(({ fields }) => {
        let rec = tables[table].find(r => r.fields[key] === fields[key]);
        if (rec) Object.assign(rec.fields, fields);
        else tables[table].push(rec = { id: `rec${++n}`, fields: { ...fields } });
        return rec;
      });
      return Response.json({ records: saved });
    }
    let records = tables[table];
    const formula = url.searchParams.get('filterByFormula') || '';
    const user = formula.match(/LOWER\(\{Username\}\)='([^']*)'/);
    if (user) records = records.filter(r => r.fields.Username.toLowerCase() === user[1] && r.fields.Active);
    const range = formula.match(/'([^']+)'\)\), IS_BEFORE\(\{Sold at\}, '([^']+)'/);
    if (range) records = records.filter(r => r.fields['Sold at'] >= range[1] && r.fields['Sold at'] < range[2]);
    const start = Number(url.searchParams.get('offset') || 0);
    const size = Number(url.searchParams.get('pageSize') || 100);
    const end = start + size;
    return Response.json({ records: records.slice(start, end), offset: end < records.length ? String(end) : undefined });
  }
  return { fetch, calls };
}
