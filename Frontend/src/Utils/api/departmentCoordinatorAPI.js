// The backend scopes these requests from the authenticated department
// coordinator's college and department, so the same read helpers are shared
// without trusting a client-supplied college or department id.
export { collegeCoordinatorApi as departmentCoordinatorApi } from "./collegeCoordinatorAPI";
