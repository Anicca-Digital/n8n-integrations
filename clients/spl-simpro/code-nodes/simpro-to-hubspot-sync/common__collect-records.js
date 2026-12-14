// Node: Collect Records   (all five sync workflows)
// Collapses the per-record Simpro detail results into ONE item: the records that were fetched, plus the ones that
// could not be (deleted in Simpro since they were listed, or a failed fetch). Every fetched record is synced.
const cfg = $('Build Sync Window').first().json;
const ids = $('Build Record List').all().map(i => String(i.json.id));

const records = [];
const skippedGone = [];
const failures = [];

$input.all().forEach((item, k) => {
  // With "continue on error" a failed fetch comes back as an item carrying `error`, paired to its input item.
  const idx = (item.pairedItem && item.pairedItem.item !== undefined) ? item.pairedItem.item : k;
  const simproId = ids[idx];
  const j = item.json ?? {};
  if (j.error !== undefined && (j.ID === undefined || j.ID === null)) {
    const msg = typeof j.error === 'string' ? j.error : JSON.stringify(j.error);
    if (/\b404\b|could not be found|not found/i.test(msg)) skippedGone.push(simproId); // deleted since it was listed
    else failures.push({ type: cfg.recordType, id: simproId, error: msg.slice(0, 300) });
    return;
  }
  if (j.ID === undefined || j.ID === null) {
    failures.push({ type: cfg.recordType, id: simproId, error: 'Simpro returned a record with no ID' });
    return;
  }
  records.push(j);
});

return [{ json: { fetched: ids.length, records, skippedGone, failures } }];
