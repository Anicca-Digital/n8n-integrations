// BAR001:Baresque | SUB | Get Jim2 Job total (v2) | node: Parse Stock Lines
// Source of truth is the workflow JSON; keep this copy in step.
// 1. Get the stringified 'data' field from the input
const rawDataString = $input.first().json.data;

// 2. Parse that string back into a real JavaScript object
const parsedData = JSON.parse(rawDataString);

// 3. n8n works best when we return an array of items. 
// We reach into the nested 'data' array from your source.
return parsedData.data.map(item => {
  return {
    id: item.id,
    type: item.type,
    ...item.attributes // This flattens the attributes so qty, stockCode, etc., are at the top level
  };
});
