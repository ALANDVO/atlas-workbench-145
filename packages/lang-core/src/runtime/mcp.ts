/**
 * extractToolResult - Extract human-readable text from MCP tool call results.
 *
 * Handles the content array from MCP tool results, joining text blocks with newlines
 * and returning raw content blocks when no text is present (for image/audio/resource results).
 *
 * Fixes (matching @openuidev/server behavior):
 *   1. Text blocks joined with "\n" so separate blocks stay separate.
 *   2. Results with no text block return the raw content array when content exists.
 *   3. Error results with only structuredContent fall back to JSON.stringify for the message.
 */
export interface McpContent {
  type: "text" | "image" | "resource" | "resource_link" | "audio";
  text?: string;
  blob?: string;
  uri?: string;
  structuredContent?: any;
}

/**
 * Extracts a human-readable string or content array from an MCP tool result.
 * Returns the joined text string if text blocks exist, otherwise returns the raw content array.
 * Returns null only when there is no content at all.
 */
export function extractToolResult(result: { content: McpContent[]; structuredContent?: any; isError?: boolean }): string | any[] | null {
  const textParts: string[] = [];
  const nonTextBlocks: McpContent[] = [];

  // Iterate over content blocks
  for (const block of result.content) {
    if (block.type === "text" && block.text !== undefined) {
      textParts.push(block.text);
    } else {
      nonTextBlocks.push(block);
    }
  }

  // If there are text blocks, join them with newlines and return the string
  if (textParts.length > 0) {
    return textParts.join("\n");
  }

  // If there are no text blocks but there are content blocks, return the raw content array
  if (nonTextBlocks.length > 0) {
    return nonTextBlocks;
  }

  // No content at all
  return null;
}

/**
 * Extracts an error message from a result.
 * Priority:
 *   1. Text blocks (joined with newlines)
 *   2. `error` property on the result
 *   3. `structuredContent` -> JSON.stringify fallback
 *   4. "Unknown error"
 */
export function extractErrorMessage(result: { content: McpContent[]; structuredContent?: any; isError?: boolean; error?: string }): string {
  // Try to get a text message first (from content blocks)
  const textResult = extractToolResult(result);
  if (typeof textResult === "string" && textResult.length > 0) {
    return textResult;
  }

  // Try the error property
  if (result.error && typeof result.error === "string" && result.error.length > 0) {
    return result.error;
  }

  // Fall back to structuredContent
  if (result.structuredContent !== undefined && result.structuredContent !== null) {
    try {
      return JSON.stringify(result.structuredContent);
    } catch {
      return String(result.structuredContent);
    }
  }

  return "Unknown error";
}
