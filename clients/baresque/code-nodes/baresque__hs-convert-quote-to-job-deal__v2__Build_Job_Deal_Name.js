// BAR001:Baresque | SUB | Convert HS Quote to HS Job Deal (v2) | node: Build Job Deal Name
// Source of truth is the workflow JSON; keep this copy in step.
// 1. Access the current item's data correctly
const inputData = $input.first().json;

// 2. Define your variables based on your node's incoming fields
var dealName = inputData.properties.dealname.value.toString();
const quoteId = inputData.properties.jim2_quote_id.value.toString();
const quoteString = '' + quoteId;
const jobString = '' + $('Start').first().json["Jim2 Job ID"].toString();
const dealNameString = dealName.split(" - ")[0].trim();

// 3. Perform the swap
var updatedDealName = dealNameString + ' - ' + quoteString + ' / ' + jobString;

// 4. Return the result in the required format
return {
  originalDealName: dealName,
  newDealName: updatedDealName
};
