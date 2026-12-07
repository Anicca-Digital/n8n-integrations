const ids = $input.all().map(i => i.json.contactId).filter(Boolean);
return [{ json: { contactIds: [...new Set(ids)] } }];