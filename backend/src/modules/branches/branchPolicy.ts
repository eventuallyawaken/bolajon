export function resolveHasBranches(
  featuresRaw: unknown,
  branches: { id: string; name: string }[]
): boolean {
  if (branches.length === 0) return false;
  if (branches.length > 1) return true;
  const f = (featuresRaw as Record<string, any>) || {};
  return Boolean(f.hasCustomBranches);
}
