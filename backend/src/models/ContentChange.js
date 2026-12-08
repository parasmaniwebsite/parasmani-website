import mongoose from "mongoose";

/* Dated record of every site-content field an admin changed, so any change
   can be reviewed and undone. `before: null` means the built-in default. */
const contentChangeSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, index: true },
    index: { type: Number, required: true },
    field: { type: String, required: true },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    adminEmail: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model("ContentChange", contentChangeSchema);
