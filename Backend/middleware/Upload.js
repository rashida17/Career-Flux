
import multer from "multer";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

const FOLDERS = {
  logo: "careerflux/logos",
  coverImage: "careerflux/covers",
  photo: "careerflux/photos",
  evidence: "careerflux/complaints",
};

// Configure Cloudinary lazily so .env is loaded first
const configure = () =>
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

// Common Cloudinary upload function
const uploadBuffer = (buffer, folder, resourceType = "image") =>
  new Promise((resolve, reject) => {
    configure();

    cloudinary.uploader
      .upload_stream(
        {
          folder,
          resource_type: resourceType,
        },
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      )
      .end(buffer);
  });

// Existing image upload configuration
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (["image/png", "image/jpeg"].includes(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Only PNG or JPG images are allowed."));
  },
});

// Existing image upload middleware
export const imageUpload = {
  fields: (spec) => (req, res, cb) =>
    memoryUpload.fields(spec)(req, res, async (err) => {
      if (err) return cb(err);

      try {
        const files = Object.values(req.files || {}).flat();

        await Promise.all(
          files.map(async (file) => {
            const result = await uploadBuffer(
              file.buffer,
              FOLDERS[file.fieldname] || "careerflux/misc"
            );

            file.cloudUrl = result.secure_url;
            file.publicId = result.public_id;
            file.buffer = undefined;
          })
        );

        cb();
      } catch (error) {
        cb(error);
      }
    }),
};

// Complaint evidence allowed formats
const allowedEvidenceTypes = {
  "application/pdf": [".pdf"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};

// Separate Multer configuration for complaint evidence
const complaintMemoryUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const validExtensions = allowedEvidenceTypes[file.mimetype];

    if (!validExtensions || !validExtensions.includes(extension)) {
      return cb(
        new Error("Only PDF, PNG, JPG and JPEG files are allowed.")
      );
    }

    cb(null, true);
  },
});

// Upload complaint evidence to Cloudinary
export const complaintUpload = (req, res, next) => {
  complaintMemoryUpload.single("evidence")(req, res, async (err) => {
    if (err) {
      console.error("COMPLAINT MULTER ERROR:", err);
      return next(err);
    }

    try {
      if (!req.file) {
        console.log("No complaint evidence file was uploaded.");
        return next();
      }

      console.log("Uploading complaint evidence to Cloudinary...");
      console.log("File name:", req.file.originalname);
      console.log("File size:", req.file.size);

      const result = await uploadBuffer(
        req.file.buffer,
        FOLDERS.evidence,
        "auto"
      );

      console.log("CLOUDINARY UPLOAD RESULT:", result);
      console.log("CLOUDINARY URL:", result.secure_url);

      if (!result?.secure_url) {
        throw new Error("Cloudinary did not return a secure URL.");
      }

      req.file.cloudUrl = result.secure_url;
      req.file.publicId = result.public_id;
      req.file.resourceType = result.resource_type;
      req.file.buffer = undefined;

      console.log("Complaint evidence uploaded successfully.");

      next();
    } catch (error) {
      console.error("CLOUDINARY COMPLAINT UPLOAD ERROR:", error);
      next(error);
    }
  });
};

// Extract Cloudinary public ID from URL
const publicIdFromUrl = (url) => {
  const m = url.match(/\/upload\/(?:v\d+\/)?(.+?)\.[a-z0-9]+$/i);
  return m ? decodeURIComponent(m[1]) : null;
};

// Delete an image from Cloudinary
export const removeFile = (ref) => {
  if (!ref) return;

  if (/^https?:\/\/res\.cloudinary\.com\//i.test(ref)) {
    const id = publicIdFromUrl(ref);

    if (id) {
      configure();

      cloudinary.uploader
        .destroy(id, { resource_type: "image" })
        .catch((error) => {
          console.error("CLOUDINARY DELETE ERROR:", error);
        });
    }
  }
};

// Get uploaded file URL for saving in MongoDB
export const toCloudUrl = (file) =>
  file ? file.cloudUrl || "" : "";
