import { isValidElement, type ReactNode } from "react";

/** Best-effort plain text for aria-labels when content is React nodes. */
export function plainTextFromReactNode(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    return node.map(plainTextFromReactNode).filter(Boolean).join(" ");
  }
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    return plainTextFromReactNode(props.children);
  }
  return "";
}
