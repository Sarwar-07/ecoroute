export function getDashboardPathByRole(role) {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "operator":
      return "/operator/dashboard";
    case "customer":
    default:
      return "/dashboard";
  }
}

export function getRoleLabel(role) {
  switch (role) {
    case "admin":
      return "Admin";
    case "operator":
      return "Operator";
    case "customer":
    default:
      return "Customer";
  }
}
