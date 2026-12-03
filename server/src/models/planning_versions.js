import { createModel } from "./baseModel.js";

export default createModel("planning_versions", ["id"], {
  generatedColumns: ["published_session_id"],
});