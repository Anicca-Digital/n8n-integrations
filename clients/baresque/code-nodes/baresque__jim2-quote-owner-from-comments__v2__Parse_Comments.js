var return_json = [];

for (const item of $input.all()) {
  // We use spread syntax (...) to push if you have multiple inputs, 
  // or simple assignment if you just have one input.
  const parsed = JSON.parse(item.json.data).data;
  return_json = parsed; 
}

return return_json;