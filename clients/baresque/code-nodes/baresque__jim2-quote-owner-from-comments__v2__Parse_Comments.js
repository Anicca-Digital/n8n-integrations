// BAR001:Baresque | SUB | Get Quote Owner from Quote Comments (v2) | node: Parse Comments
// Source of truth is the workflow JSON; keep this copy in step.
var return_json = [];

for (const item of $input.all()) {
  // We use spread syntax (...) to push if you have multiple inputs, 
  // or simple assignment if you just have one input.
  const parsed = JSON.parse(item.json.data).data;
  return_json = parsed; 
}

return return_json;
