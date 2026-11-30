// BAR001:Baresque | SUB | Get Jim2 Quote details (v2) | node: Parse Quote JSON
// Source of truth is the workflow JSON; keep this copy in step.
var return_json;

for (const item of $input.all()) {
  return_json = JSON.parse(item.json.data);
}

return [{
  return_json
}];
