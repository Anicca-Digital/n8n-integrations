// Jim2 quote -> the HubSpot deal properties that are not part of the base sync.
// Edit BRAND_MAP when a branch is added. Branch codes that are not listed leave the brand unchanged.
const BRAND_MAP = {
  BF:  '0',        // Baresque Factory  -> Baresque Group
  BIP: '0',        // Baresque I.P      -> Baresque Group
  BT:  '0',        // Baresque Trading  -> Baresque Group
  BG:  '344677'    // Botton Gardiner   -> B+G
  // HubSpot options also exist for func. (348152) and Zintra (378848): add their Jim2 branch codes here
};
const q = $('Get Jim2 Quote').first().json.return_json.data;
const a = q.attributes || {};
const branch = String(a.BranchCode ?? '').trim().toUpperCase();
const props = {};
const brand = BRAND_MAP[branch];
if (brand !== undefined) props.hs_all_assigned_business_unit_ids = brand;
props.second_tender_flag = String(a.Priority ?? '').trim().toLowerCase() === '2nd tenderer' ? 'true' : 'false';
const projectName = String(a.ItemDesc ?? '').trim();
if (projectName) props.project_name = projectName;
return [{ json: {
  dealProps: props,
  unmappedBranch: brand === undefined ? branch : '',
  designerCardId: q.relationships?.from?.data?.id ?? null
} }];