export function dashboardView(hash: string) {
  if (hash === "#skem") return "skem";
  if (hash === "#assignments" || hash === "#due") return "assignments";
  if (["#presensi", "#agenda", "#week"].includes(hash)) return "presensi";
  return "dashboard";
}
