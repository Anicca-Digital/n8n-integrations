// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Parse Email
// Source of truth is the workflow JSON; keep this copy in step.
// Latest email in the thread, its quote or job number, and the contact addresses (To only, external only).
const s = $('Settings').first().json;
const msgs = ($input.first().json.results || []).filter(m => m.type === 'MESSAGE');
if (!msgs.length) return [{ json: { found: false } }];
msgs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
const m = msgs[0];
const subject = m.subject || '';
const q = subject.match(new RegExp(s.quoteRegex));
const j = subject.match(new RegExp(s.jobRegex));
const recipients = m.recipients || [];
// HubSpot marks each recipient (recipientField) when it can. If it does not, fall back to all recipients and say so in the log.
const toFieldAvailable = recipients.some(r => r.recipientField);
const pool = toFieldAvailable ? recipients.filter(r => String(r.recipientField || '').toUpperCase() === 'TO') : recipients;
const emails = pool.map(r => {
  const via = String(r.name || '').match(/\(via\s+([^)]+)\)/i);   // shared mailbox aliases show the real address in "(via ...)"
  return (via && via[1] ? via[1] : (r.deliveryIdentifier?.value || '')).trim().toLowerCase();
}).filter(e => e && !s.internalDomains.some(d => e.endsWith(d)));
const toEmails = [...new Set(emails)];
return [{ json: {
  found: true, messageId: m.id, threadId: m.conversationsThreadId, subject,
  quoteNumber: q ? q[1] : null, jobNumber: j ? j[1] : null,
  toEmails, firstToEmail: toEmails[0] || null, toFieldAvailable,
  from: m.senders?.[0]?.deliveryIdentifier?.value || '', direction: m.direction || '',
  html: m.richText || '', text: m.text || '', createdAt: m.createdAt,
  attachmentIds: (m.attachments || []).map(a => a.fileId)
} }];
