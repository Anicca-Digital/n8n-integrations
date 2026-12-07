const rawData = $input.first().json.data;
const jsonObject = JSON.parse(rawData);

//const quoteNo = jsonObject.data.attributes.quoteNo;

return {
  jsonObject: jsonObject
};