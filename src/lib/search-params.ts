type ParamValue = string | string[] | undefined;

/** A free-text URL parameter, trimmed and limited in size. Repeated ones are ignored. */
export function textParam(value: ParamValue) {
  return typeof value === "string" ? value.trim().slice(0, 200) : "";
}
