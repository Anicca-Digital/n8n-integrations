// BAR001:Baresque | SUB | Get Jim2 Job total (v2) | node: Sum Line Totals
// Source of truth is the workflow JSON; keep this copy in step.
let grandTotal = 0;

// 1. Loop through all items
for (const item of $input.all()) {
  const qty = item.json.qty || 0;
  const price = item.json.unitPriceTF || 0;
  
  grandTotal += (qty * price);
}

// 2. Round to 2 decimal places
// We multiply by 100, round, then divide by 100 to keep it as a Number type
const roundedTotal = Math.round(grandTotal * 100) / 100;

return {
  total: roundedTotal,
  itemCount: $input.all().length
};
