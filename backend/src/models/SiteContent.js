import mongoose from "mongoose";

/* Admin overrides for fixed site sections (packaging, certificate cards).
   The site's built-in text and images are the defaults; a document here only
   holds the fields an admin has changed, per item index. */
const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    items: [
      {
        _id: false,
        index: { type: Number, required: true },
        fields: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
  },
  { timestamps: true, minimize: false },
);

export default mongoose.model("SiteContent", siteContentSchema);
