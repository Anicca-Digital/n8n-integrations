// BAR001:Baresque | SUB | Get Quote Owner from Quote Comments (v2) | node: Combine Comments and BD Name
// Source of truth is the workflow JSON; keep this copy in step.
// 1. Get all input items
const items = $input.all();

// 2. Prepare variables
let allCommentsText = [];
let foundNames = new Set(); // Using a 'Set' automatically removes duplicates
const regex = /BD\s*=\s*([^\r\n]+)/i;

// 3. Loop through every comment item
for (const item of items) {
  const comment = item.json.attributes?.comment || "";

  if (comment.trim() !== "") {
    // A. Add to the master string list
    allCommentsText.push(comment);

    // B. Check for "BD = [Name]"
    const match = comment.match(regex);
    if (match && match[1]) {
      // Add the name to our list (e.g. "John Doe")
      foundNames.add(match[1].trim());
    }
  }
}

// 4. Return the combined result as a SINGLE item
return [
  {
    json: {
      // Join all comments with a double newline for readability
      combined_text: allCommentsText.join("\n\n"),
      
      // Convert the Set of names back to a comma-separated string
      // (e.g., "John Doe" or "John Doe, Jane Smith")
      bd_names: Array.from(foundNames).join(", ") || null
    }
  }
];
