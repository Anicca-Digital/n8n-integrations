// BAR001:Baresque | SUB | Sync Jim2 Job to HubSpot Deal (v2) | node: Parse Job JSON
// Source of truth is the workflow JSON; keep this copy in step.
const rawData = $input.first().json.data;
const jsonObject = JSON.parse(rawData);

//const quoteNo = jsonObject.data.attributes.quoteNo;

return {
  jsonObject: jsonObject
};
