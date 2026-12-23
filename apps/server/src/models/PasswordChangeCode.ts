import { Schema, model } from "mongoose";

// Şifre değiştirme için e-postayla gönderilen tek kullanımlık kod. Kodun kendisi saklanmaz, yalnızca özeti.
const passwordChangeCodeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Süresi dolan kayıtlar otomatik silinir.
passwordChangeCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordChangeCodeModel = model("PasswordChangeCode", passwordChangeCodeSchema);
