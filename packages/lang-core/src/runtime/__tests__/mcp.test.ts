/**
 * Tests for extractToolResult and extractErrorMessage
 * 
 * Coverage for Issue #1866 fixes:
 * 1. Text blocks joined with "\n" separator
 * 2. Results with no text block return raw content array
 * 3. JSON blocks stay parseable (not concatenated without separator)
 * 4. Image/audio/resource results return content instead of null
 * 5. Error results with structuredContent fall back to JSON.stringify
 */

import { extractToolResult, extractErrorMessage } from "../mcp";

describe("extractToolResult", () => {
  // Two text blocks -> joined with newline
  it("joins two text blocks with \\n separator", () => {
    const result: any = {
      content: [
        { type: "text", text: "line one" },
        { type: "text", text: "line two" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result);
    expect(output).toBe("line one\nline two");
  });

  // Two JSON blocks -> stay parseable (not concatenated)
  it("keeps two JSON blocks parseable by joining with \\n", () => {
    const result: any = {
      content: [
        { type: "text", text: JSON.stringify({ id: 1 }) },
        { type: "text", text: JSON.stringify({ id: 2 }) }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result) as string;
    // Should be parseable as two JSON values separated by newline
    const lines = output.split("\n");
    expect(lines.length).toBe(2);
    expect(JSON.parse(lines[0])).toEqual({ id: 1 });
    expect(JSON.parse(lines[1])).toEqual({ id: 2 });
  });

  // Image-only result -> returns content array instead of null
  it("returns content array for image-only result", () => {
    const result: any = {
      content: [
        { type: "image", blob: "base64-data" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result) as any[];
    expect(Array.isArray(output)).toBe(true);
    expect(output).toHaveLength(1);
    expect(output[0].type).toBe("image");
  });

  // Audio-only result -> returns content array instead of null
  it("returns content array for audio-only result", () => {
    const result: any = {
      content: [
        { type: "audio", blob: "base64-audio" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result) as any[];
    expect(Array.isArray(output)).toBe(true);
    expect(output).toHaveLength(1);
    expect(output[0].type).toBe("audio");
  });

  // Resource-only result -> returns content array instead of null
  it("returns content array for resource-only result", () => {
    const result: any = {
      content: [
        { type: "resource", uri: "https://example.com/file.zip" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result) as any[];
    expect(Array.isArray(output)).toBe(true);
    expect(output).toHaveLength(1);
    expect(output[0].type).toBe("resource");
  });

  // Resource link-only result -> returns content array instead of null
  it("returns content array for resource_link-only result", () => {
    const result: any = {
      content: [
        { type: "resource_link", uri: "https://example.com/link" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result) as any[];
    expect(Array.isArray(output)).toBe(true);
    expect(output).toHaveLength(1);
    expect(output[0].type).toBe("resource_link");
  });

  // Mixed: text + non-text blocks -> text blocks joined
  it("handles mixed text and non-text blocks", () => {
    const result: any = {
      content: [
        { type: "text", text: "hello" },
        { type: "image", blob: "base64" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result);
    expect(output).toBe("hello");
  });

  // Empty content -> returns null
  it("returns null for empty content", () => {
    const result: any = {
      content: [],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result);
    expect(output).toBeNull();
  });

  // Single text block -> returns the text as-is
  it("returns single text block as-is", () => {
    const result: any = {
      content: [
        { type: "text", text: "just one line" }
      ],
      structuredContent: undefined,
      isError: false
    };
    const output = extractToolResult(result);
    expect(output).toBe("just one line");
  });
});

describe("extractErrorMessage", () => {
  // Error with text message -> returns the text
  it("returns text message from error result", () => {
    const result: any = {
      content: [],
      structuredContent: undefined,
      isError: true,
      error: "Specific error message"
    };
    const output = extractErrorMessage(result);
    expect(output).toBe("Specific error message");
  });

  // Error with only structuredContent -> falls back to JSON.stringify
  it("falls back to JSON.stringify for structuredContent-only error", () => {
    const result: any = {
      content: [],
      structuredContent: { code: 400, message: "Bad request" },
      isError: true
    };
    const output = extractErrorMessage(result);
    const parsed = JSON.parse(output);
    expect(parsed.code).toBe(400);
    expect(parsed.message).toBe("Bad request");
  });

  // Error with no content -> returns "Unknown error"
  it("returns Unknown error for result with no message", () => {
    const result: any = {
      content: [],
      structuredContent: undefined,
      isError: true
    };
    const output = extractErrorMessage(result);
    expect(output).toBe("Unknown error");
  });
});
