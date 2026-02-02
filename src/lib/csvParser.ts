/**
 * Robust CSV parser that handles quoted values and commas within fields
 */
export function parseCSVLine(line: string): string[] {
  const values: string[] = []
  let currentValue = ""
  let inQuotes = false
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const nextChar = line[i + 1]
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote (double quote)
        currentValue += '"'
        i++ // Skip next quote
      } else {
        // Toggle quote state
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      values.push(currentValue.trim())
      currentValue = ""
    } else {
      currentValue += char
    }
  }
  
  // Add the last value
  values.push(currentValue.trim())
  
  return values
}

