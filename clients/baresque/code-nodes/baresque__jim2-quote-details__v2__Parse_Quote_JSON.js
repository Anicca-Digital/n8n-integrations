var return_json;

for (const item of $input.all()) {
  return_json = JSON.parse(item.json.data);
}

return [{
  return_json
}];