import { Express, Request, Response } from "express";
import multer from "multer";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

export function registerUploadRoute(app: Express) {
  app.post(
    "/api/upload",
    upload.single("file"),
    async (req: Request & { file?: Express.Multer.File }, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No file provided" });
        }
        const ext = req.file.originalname.split(".").pop() ?? "jpg";
        const key = `complaints/${nanoid()}.${ext}`;
        const { url } = await storagePut(key, req.file.buffer, req.file.mimetype);
        return res.json({ url, key });
      } catch (err) {
        console.error("[Upload] Error:", err);
        return res.status(500).json({ error: "Upload failed" });
      }
    }
  );
}
