import { createModel } from "./baseModel.js";

export default createModel("user_roles", ["id"], {
  generatedColumns: ["scope_department_id"],
});