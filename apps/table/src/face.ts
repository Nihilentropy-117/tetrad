// Physical duplicates share a texture and reference image.
export function face(id: string) {
  return id.slice(0, id.lastIndexOf("-"));
}
export function title(id: string) {
  return face(id)
    .replace("-", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
